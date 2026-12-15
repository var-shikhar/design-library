import { hostname } from 'node:os';
import type pg from 'pg';
import type { Ctx } from './context.ts';
import { claim, complete, fail, jobSignals, releaseStale, type Job } from './queue/index.ts';
import { IMPORT_JOB, runImport } from './pipeline/imports.ts';
import { closeBrowser } from './capture/browser.ts';
import { ANALYSIS_JOB, runAnalysisJob } from './pipeline/analyse.ts';
import { COMPONENTS_JOB, buildComponents } from './pipeline/components.ts';

export type JobHandler = (ctx: Ctx, job: Job) => Promise<void>;

/** Job types and what runs them. */
export const HANDLERS: Record<string, JobHandler> = {
  [IMPORT_JOB]: async (ctx, job) => {
    const r = await runImport(ctx, job.payload.import_id, { finalAttempt: job.attempts >= job.max_attempts });
    if (r.status === 'failed') throw Object.assign(new Error((r.error as any)?.message ?? 'Import failed'), { retryable: false });
  },
  [ANALYSIS_JOB]: async (ctx, job) => {
    await runAnalysisJob(ctx, job.payload.reference_id, { review: job.payload.review !== false });
  },
  [COMPONENTS_JOB]: async (ctx, job) => {
    await buildComponents(ctx, job.payload.reference_id, { maxComponents: job.payload.max_components, minConfidence: job.payload.min_confidence });
  },
};

export interface WorkerOptions { concurrency?: number; pollMs?: number; staleMs?: number; types?: string[]; log?: (m: string) => void }

/**
 * Claims jobs from the Postgres queue and runs them. It wakes on NOTIFY when a job is added and
 * also polls, so a missed notification only delays work. Several workers can run side by side.
 */
export class Worker {
  ctx: Ctx;
  id = `${hostname()}:${process.pid}:${Math.random().toString(36).slice(2, 8)}`;
  private running = 0;
  private stopped = true;
  private timer?: NodeJS.Timeout;
  private listener?: pg.PoolClient;
  private opts: Required<Omit<WorkerOptions, 'types'>> & { types?: string[] };
  private idleWaiters: (() => void)[] = [];
  private onSignal = () => this.fill();

  constructor(ctx: Ctx, opts: WorkerOptions = {}) {
    this.ctx = ctx;
    this.opts = {
      concurrency: opts.concurrency ?? ctx.config.worker.concurrency,
      pollMs: opts.pollMs ?? ctx.config.worker.pollMs,
      staleMs: opts.staleMs ?? ctx.config.worker.staleMs,
      types: opts.types,
      log: opts.log ?? ((m) => console.log(`[worker] ${m}`)),
    };
  }

  /** Runs one job if one is ready. Returns false when the queue had nothing runnable. */
  async runOne(): Promise<boolean> {
    const job = await claim(this.ctx.db, this.id, this.opts.types ?? Object.keys(HANDLERS));
    if (!job) return false;
    const handler = HANDLERS[job.type];
    const t0 = Date.now();
    try {
      if (!handler) throw Object.assign(new Error(`No handler for job type ${job.type}`), { retryable: false });
      await handler(this.ctx, job);
      await complete(this.ctx.db, job.id);
      this.opts.log(`job ${job.id} ${job.type} done in ${Date.now() - t0} ms`);
    } catch (e: any) {
      const r = await fail(this.ctx.db, job, e, { retryable: e?.retryable !== false });
      this.opts.log(`job ${job.id} ${job.type} failed (attempt ${job.attempts}/${job.max_attempts}): ${e?.message}${r.retried ? `; retrying in ${r.delayMs} ms` : ''}`);
    }
    return true;
  }

  /** Runs jobs until none is ready now. Tests and the CLI use this; it does not wait for backoff. */
  async drain(max = 1000): Promise<number> {
    let n = 0;
    while (n < max && (await this.runOne())) n++;
    return n;
  }

  /** Starts one runner, which keeps claiming jobs until none is ready. */
  private pump() {
    if (this.stopped || this.running >= this.opts.concurrency) return;
    this.running++;
    (async () => {
      try {
        while (!this.stopped && (await this.runOne()));
      } catch (e: any) {
        this.opts.log(`claim error: ${e.message}`);
      } finally {
        this.running--;
        this.idle();
      }
    })();
  }

  private idle() {
    if (this.running === 0) for (const w of this.idleWaiters.splice(0)) w();
  }

  async start() {
    this.stopped = false;
    const released = await releaseStale(this.ctx.db, this.opts.staleMs);
    if (released) this.opts.log(`released ${released} jobs left by a stopped worker`);
    jobSignals.on('job', this.onSignal);
    // LISTEN needs a session connection. Through a transaction pooler (Neon's -pooler host) it may fail
    // or never deliver, so the worker then relies on the in-process signal and polling.
    try {
      this.listener = await this.ctx.db.connect();
      await this.listener.query('LISTEN dil_jobs');
      this.listener.on('notification', () => this.fill());
      this.listener.on('error', (e) => this.opts.log(`listen connection lost (${e.message}); polling continues`));
    } catch (e: any) {
      this.opts.log(`LISTEN unavailable (${e.message}); polling every ${this.opts.pollMs} ms`);
      this.listener?.release(true);
      this.listener = undefined;
    }
    this.timer = setInterval(() => {
      releaseStale(this.ctx.db, this.opts.staleMs).catch(() => {});
      this.fill();
    }, this.opts.pollMs);
    this.opts.log(`started ${this.id}, concurrency ${this.opts.concurrency}`);
    this.fill();
  }

  private fill() {
    while (!this.stopped && this.running < this.opts.concurrency) this.pump();
  }

  /** Stops taking jobs and waits for the running ones to finish. */
  async stop() {
    this.stopped = true;
    jobSignals.off('job', this.onSignal);
    if (this.timer) clearInterval(this.timer);
    if (this.listener) {
      await this.listener.query('UNLISTEN dil_jobs').catch(() => {});
      this.listener.release();
      this.listener = undefined;
    }
    if (this.running > 0) await new Promise<void>((r) => this.idleWaiters.push(r));
    await closeBrowser();
  }
}
