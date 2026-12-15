import type { MailSettings } from './config.ts';

/**
 * Sends the service's own email: address checks, password resets and invites. Mail goes through an
 * HTTP API (Resend), because free hosts such as Render block SMTP ports. `console` prints mail to the
 * log for local use, and `memory` keeps it in `outbox` for tests. Nothing here sends marketing mail.
 */
export interface Mail { to: string; subject: string; text: string }

export const outbox: Mail[] = [];

export async function sendMail(settings: MailSettings, mail: Mail): Promise<void> {
  if (settings.driver === 'memory') { outbox.push(mail); return; }
  if (settings.driver === 'console') {
    console.log(`[mail] to=${mail.to} subject="${mail.subject}"\n${mail.text}\n[/mail]`);
    return;
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${settings.resendApiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: settings.from, to: [mail.to], subject: mail.subject, text: mail.text }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    // The reply body may name the account; keep only the status in the error.
    throw new Error(`The mail service refused the message (HTTP ${res.status})`);
  }
}
