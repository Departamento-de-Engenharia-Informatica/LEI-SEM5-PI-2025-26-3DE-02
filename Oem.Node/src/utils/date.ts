export function parseDateOnly(value: string): Date {
  // Accept YYYY-MM-DD and convert to UTC midnight
  const [y, m, d] = value.split('-').map(Number);
  return new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
}
