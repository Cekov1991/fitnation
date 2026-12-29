/** Home and Plans show the same two kinds of plan. */
export const PLAN_TABS = [
  { id: 'programs', label: 'My Program' },
  { id: 'customPlans', label: 'Custom Plans' },
] as const

export type PlanType = (typeof PLAN_TABS)[number]['id']
