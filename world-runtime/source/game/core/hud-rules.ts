/**
 * What earns a place on screen. Pure rules, so they can be tested.
 * The HUD shows a need only when it is low, and only one goal at a time.
 */
export const LOW_NEED = 35, URGENT_NEED = 15, MAX_NEEDS = 3;

export function lowNeeds(needs: Record<string, number>) {
  return Object.entries(needs)
    .filter(([, v]) => Number.isFinite(v) && v < LOW_NEED)
    .sort((a, b) => a[1] - b[1])
    .slice(0, MAX_NEEDS)
    .map(([id, v]) => ({ id, value: Math.max(0, Math.round(v)), urgent: v < URGENT_NEED }));
}

export function nextGoal<Q extends { id: string; done?: boolean }>(quests: Q[], local: Record<string, boolean> = {}) {
  if (!quests.length) return null;
  const left = quests.filter((q) => !q.done && !local[q.id]);
  return { quest: left[0] ?? null, done: quests.length - left.length, total: quests.length };
}
