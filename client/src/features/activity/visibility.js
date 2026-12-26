// Who sees an activity entry.
//   with `userIds`   only those people (a payment or reminder between two members)
//   without          every member of the entry's group (expense added, over budget, group changes)
// `groupIds` is the set of group ids the signed-in person belongs to.
export const canSeeActivity = (item, meId, groupIds) =>
  item.userIds ? item.userIds.includes(meId) : groupIds.has(item.groupId);
