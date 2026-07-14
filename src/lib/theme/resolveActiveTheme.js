function startOfDay(value) {
  const d = new Date(value);
  d.setHours(0, 0, 0, 0);
  return d;
}

// Overrides never overlap (enforced backend-side), so at most one can match
// a given date — matching by day, so an override applies for its full date
// range regardless of time-of-day.
export function resolveActiveTheme(baseTheme, overrides, date = new Date()) {
  const target = startOfDay(date);
  const match = (overrides || []).find((o) => {
    return target >= startOfDay(o.startDate) && target <= startOfDay(o.endDate);
  });
  return match ? match.theme : baseTheme || null;
}
