export const date = (d: string) => new Date(d + "T00:00:00Z");
export const iso = (d: Date) => d.toISOString().slice(0, 10);
export const plus = (d: string, n: number) =>
  iso(new Date(+date(d) + 86400000 * n));
export const diff = (a: string, b: string) => (+date(b) - +date(a)) / 86400000;
export const month = (d: string) => d.slice(0, 7) + "-01";
export const weekday = (d: string) => (date(d).getUTCDay() + 6) % 7;
export const monday = (d: string) => plus(d, -weekday(d));
export function shift(d: string, n: number) {
  const a = date(month(d));
  a.setUTCMonth(a.getUTCMonth() + n);
  const b = new Date(a);
  b.setUTCMonth(b.getUTCMonth() + 1, 0);
  a.setUTCDate(Math.min(date(d).getUTCDate(), b.getUTCDate()));
  return iso(a);
}
export const endMonth = (d: string) => plus(shift(month(d), 1), -1);
export function range(from: string, to: string) {
  return Array.from({ length: Math.max(0, diff(from, to) + 1) }, (_, i) =>
    plus(from, i),
  );
}
export const format = (
  d: string,
  opts: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  },
) =>
  date(d)
    .toLocaleDateString("sv-SE", { ...opts, timeZone: "UTC" })
    .replace(".", "");
export const months = "Jan Feb Mar Apr Maj Jun Jul Aug Sep Okt Nov Dec".split(
  " ",
);
const holidays = new Map<number, Set<string>>();
export function holiday(day: string) {
  const y = +day.slice(0, 4);
  if (!holidays.has(y)) {
    // Gregorian Easter, Meeus/Jones/Butcher
    const f = Math.floor,
      a = y % 19,
      b = f(y / 100),
      c = y % 100,
      h = (19 * a + b - f(b / 4) - f((b - f((b + 8) / 25) + 1) / 3) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * f(c / 4) - h - (c % 4)) % 7;
    const easter = plus(
      y + "-03-01",
      h + l - 7 * f((a + 11 * h + 22 * l) / 451) + 21,
    );
    const sat = (s: string) => plus(y + s, (12 - weekday(y + s)) % 7);
    holidays.set(
      y,
      new Set([
        ...["01-01", "01-06", "05-01", "06-06", "12-25", "12-26"].map(
          (d) => y + "-" + d,
        ),
        ...[-2, 0, 1, 39, 49].map((n) => plus(easter, n)),
        sat("-06-20"),
        sat("-10-31"),
      ]),
    );
  }
  return holidays.get(y)!.has(day) || weekday(day) === 6;
}
