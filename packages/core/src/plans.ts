/**
 * Plans and their limits. Billing is not switched on: there are no prices here and nothing charges
 * anyone. The platform owner moves a workspace between plans in the owner panel. `null` means no limit.
 */
export interface PlanLimits {
  members: number | null;
  api_keys: number | null;
  imports_per_month: number | null;
  references: number | null;
  api_requests_per_day: number | null;
}
export interface Plan { id: string; name: string; summary: string; limits: PlanLimits; public: boolean }

export const PLANS: Record<string, Plan> = {
  free: {
    id: 'free', name: 'Free', public: true,
    summary: 'For one person or a small team trying the library with their own references.',
    limits: { members: 3, api_keys: 2, imports_per_month: 50, references: 100, api_requests_per_day: 2_000 },
  },
  team: {
    id: 'team', name: 'Team', public: true,
    summary: 'For teams whose agents use their own design references every day.',
    limits: { members: 25, api_keys: 10, imports_per_month: 1_000, references: 5_000, api_requests_per_day: 50_000 },
  },
  library: {
    id: 'library', name: 'Library', public: false,
    summary: 'The shared library run by the service itself.',
    limits: { members: null, api_keys: null, imports_per_month: null, references: null, api_requests_per_day: null },
  },
};

export const PLAN_IDS = Object.keys(PLANS) as [string, ...string[]];
export const BILLING = { enabled: false, note: 'Billing is not switched on. Plans are set by the owner of the service.' };

export function planOf(id: string | null | undefined): Plan {
  return PLANS[id ?? 'free'] ?? PLANS.free;
}

/** The public view of the plans, for the pricing page. */
export function publicPlans() {
  return { billing: BILLING, plans: Object.values(PLANS).filter((p) => p.public) };
}
