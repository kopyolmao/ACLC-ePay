// Backend descriptions look like "First Sem - 4 period(s)|PERIODS:4,2,3,1".
// Only rewrite strings that match this shape; anything else is shown untouched.
export function formatPaymentDescription(raw) {
  if (typeof raw !== 'string') return raw;

  const match = raw.match(/^(.+?)\s*-\s*(\d+)\s*period\(s\)\|PERIODS:([^|]+)$/i);
  if (!match) return raw;

  const [, feeName, count, periods] = match;
  const ids = periods.split(',').map((id) => id.trim());
  if (!feeName.trim() || ids.length !== Number(count) || ids.some((id) => !/^\d+$/.test(id))) {
    return raw;
  }

  return `${feeName.trim()} — ${count} payment period${Number(count) === 1 ? '' : 's'}`;
}
