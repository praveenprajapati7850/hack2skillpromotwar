import { systemClock, type Clock, type HouseholdPledge } from '@vayu/shared';

/** Immutably toggles completion state of a single household pledge by ID. */
export function togglePledgeById(
  items: readonly HouseholdPledge[],
  id: string,
  clock: Clock = systemClock,
): HouseholdPledge[] {
  const updatedAtIso = clock.nowIso();
  return items.map((item) =>
    item.id === id ? { ...item, completed: !item.completed, updatedAtIso } : item,
  );
}

/** Constructs a newly completed custom household clean-air pledge. */
export function createCustomPledge(
  title: string,
  category: HouseholdPledge['category'],
  clock: Clock = systemClock,
): HouseholdPledge {
  return {
    id: `custom-${clock.nowMs()}`,
    title,
    category,
    estimatedCo2Impact: 'Custom household clean-air action',
    completed: true,
    updatedAtIso: clock.nowIso(),
  };
}
