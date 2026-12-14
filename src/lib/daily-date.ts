/** Keep route date validation independent of chart engines and saved reading parsers. */
export function validDailyDate(date: unknown): date is string {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [year, month, day] = date.split('-').map(Number);
  const actual = new Date(Date.UTC(year, month - 1, day));
  return (
    year >= 1901 &&
    year <= 2099 &&
    actual.getUTCFullYear() === year &&
    actual.getUTCMonth() === month - 1 &&
    actual.getUTCDate() === day
  );
}
