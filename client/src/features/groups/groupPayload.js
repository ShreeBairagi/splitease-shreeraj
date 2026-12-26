// Turns the values typed into the group form into what the API expects.
export function buildGroupPayload(values) {
  return {
    name: values.name.trim(),
    startDate: values.startDate || '',
    endDate: values.endDate || '',
    budget: Number(values.budget) || 0,
  };
}

// Keeps only the initial-member rows the person actually filled in (a name and an email).
export function cleanInitialMembers(rows) {
  return rows
    .map(row => ({ name: row.name.trim(), email: row.email.trim() }))
    .filter(row => row.name || row.email);
}
