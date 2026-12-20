import {
  birth,
  expand,
  fraction,
  hours,
  paid,
  type Plan,
  type Parent,
} from "./model";
import { rule, base, check, type Day } from "./rules";
import { plus, month, range, endMonth, date, shift } from "./dates";
import rates from "./tax.json";

export const municipalities = Object.keys(rates);
export const taxRate = (a: Parent, d: string) =>
  rates[a.city as keyof typeof rates][d < "2027" ? 0 : 1];
export function benefit(
  sgi: number,
  cap: number,
  qualified: boolean,
  prior: number,
) {
  return (!qualified || sgi < 85000) && prior < 180
    ? 250
    : Math.max(250, Math.round((Math.min(sgi, cap) * 0.776) / 365));
}
export function allowance(n: number, p: Plan) {
  return (
    n * p.childAmount +
    (p.extraAmount >= 0 && n > 1
      ? p.extraAmount
      : ([0, 0, 150, 730, 1740][n] ?? 1740 + 1250 * (n - 4)))
  );
}
function payroll(a: Parent, d: string) {
  const ordinary = (a.salary * a.work) / 100;
  const rate = taxRate(a, d) + a.taxAdjust;
  const tax = (wage: number, fp: number) =>
    Math.max(
      0,
      Math.round(
        (wage * Math.max(0, rate - a.wageRelief) +
          fp * Math.max(0, rate - a.fpRelief)) /
          100,
      ),
    );
  return {
    ordinary,
    rate,
    tax,
    deduction: 0,
    benefit: 0,
    supplement: 0,
    vacation: 0,
    withheld: 0,
    net: 0,
    normal: ordinary - tax(ordinary, 0),
    child: 0,
  };
}
export function calculate(p: Plan) {
  const maps = p.parents.map((_, i) => expand(p, i));
  const days: Day[] = range(p.start, p.until).map((d) => ({
    d,
    entries: p.parents.map((a, i) => {
      const b = maps[i].get(d)!,
        h = hours(a, d);
      return {
        b,
        h,
        fp: paid(b, d, h),
        ten: b.kind === "birth" && h ? b.part : 0,
      };
    }),
  }));
  const checks = check(p, days);
  let saved = p.savings,
    prior = p.parents.reduce((s, a) => s + a.usedHigh, 0),
    together = 0,
    continuous = 0,
    covered = true;
  const leave = p.parents.map(() => 0),
    suppDays = p.parents.map(() => 0),
    dob = birth(p);
  const byMonth = new Map<string, Day[]>();
  for (const day of days) {
    const m = month(day.d);
    if (!byMonth.has(m)) byMonth.set(m, []);
    byMonth.get(m)!.push(day);
  }
  const series = Array.from(byMonth, ([m, rows]) => {
    const persons = p.parents.map((a) => payroll(a, m)),
      n = date(endMonth(m)).getUTCDate();
    const totalH = p.parents.map((a) =>
      range(m, endMonth(m)).reduce((s, d) => s + hours(a, d), 0),
    );
    for (const { d, entries } of rows) {
      if (d >= dob) {
        if (entries.filter((e) => fraction(e.b) === 1).length >= 2) together++;
        if (entries.every((e) => e.h && fraction(e.b) < 1)) covered = false;
        if (covered) continuous++;
      }
      entries.forEach(({ b, h, fp, ten }, i) => {
        const a = p.parents[i],
          r = persons[i],
          part = fraction(b),
          cap = base(p, d) * 10;
        if (d >= dob) leave[i] += part;
        const schedule = h / (totalH[i] || 1);
        const ratio =
          b.kind === "birth" || b.kind === "vacation" || a.deduction === "hours"
            ? schedule
            : 1 / n;
        const loss = r.ordinary * ratio * part;
        r.deduction += loss;
        if (b.kind === "vacation" && h)
          r.vacation += loss + (r.ordinary * a.bonus) / 100;
        r.benefit +=
          ten * Math.round((Math.min(a.sgi, cap * 0.75) * 0.776) / a.yearDays) +
          fp *
            (b.level === "low" ? 180 : benefit(a.sgi, cap, a.qualifies, prior));
        if (a.eligible && fp && b.level === "high" && suppDays[i] < a.maxDays) {
          const units = Math.min(fp, a.maxDays - suppDays[i]);
          suppDays[i] += units;
          const year = r.ordinary * 12;
          r.supplement +=
            units *
            (a.model === "fixed"
              ? a.supplement
              : (Math.min(cap, year) * a.supplement +
                  Math.max(0, year - cap) * a.top) /
                36500);
        }
      });
      prior += entries.reduce(
        (s, e) => s + (e.b.level === "high" ? e.fp : 0),
        0,
      );
    }
    const child = allowance(p.extra + Number(m > month(dob)), p);
    for (const [i, r] of persons.entries()) {
      r.deduction = Math.min(r.ordinary, Math.round(r.deduction));
      r.benefit = Math.round(r.benefit);
      r.supplement = Math.round(r.supplement);
      r.vacation = Math.round(r.vacation);
      const wage = r.ordinary - r.deduction + r.vacation + r.supplement;
      r.withheld = r.tax(wage, r.benefit);
      r.child = i < p.guardians ? child / p.guardians : 0;
      r.net = wage + r.benefit - r.withheld + r.child;
    }
    const household = persons.filter((_, i) => p.parents[i].household);
    const net = household.reduce((s, r) => s + r.net, 0),
      delta = net - p.expenses;
    saved += delta;
    return {
      m,
      persons,
      child,
      net,
      delta,
      saved,
      loss: household.reduce((s, r) => s + r.normal + r.child, 0) - net,
    };
  });
  const total = series.reduce((s, r) => s + r.net, 0),
    loss = series.reduce((s, r) => s + r.loss, 0);
  const below = series.find((r) => r.net < p.min || r.saved < 0);
  if (below)
    checks.warnings.push({
      severity: "Risk",
      d: below.m,
      title: "Budgeten håller inte",
      action:
        "Öka uttaget eller minska utgifterna. Netto understiger er gräns eller sparandet tar slut.",
      source: "Räkna på föräldrapenning",
    });
  return {
    ...checks,
    series,
    together,
    leave,
    continuous,
    suppDays,
    total,
    loss,
    avg: total / series.length,
    saved,
    below,
    invalid: checks.warnings.some((w) => w.severity === "Ogiltig"),
    supplement: series.reduce(
      (s, r) =>
        s +
        r.persons.reduce(
          (n, a, i) => (p.parents[i].household ? n + a.supplement : n),
          0,
        ),
      0,
    ),
  };
}
export type Result = ReturnType<typeof calculate>;
export function checklist(p: Plan) {
  const dob = birth(p);
  const items: [
    string,
    string,
    string,
    keyof typeof import("./rules").sources,
  ][] = [
    [
      shift(p.school, -p.queue),
      "Ansök om förskoleplats",
      `Planeringsdatum ${p.queue} månader före önskad start. Kontrollera kommunens köregler.`,
      "Skollagen",
    ],
    [
      shift(dob, 12),
      "Se över SGI-skyddet",
      "Fyll ut minskad arbetstid med föräldrapenning från ettårsdagen.",
      "SGI",
    ],
  ];
  if (p.confirm)
    items.push([
      plus(dob, 13),
      "Bekräfta föräldraskapet",
      "Om ni inte är gifta kan ni normalt bekräfta digitalt under barnets första 14 dagar.",
      "Skatteverket",
    ]);
  p.parents.forEach((a, i) => {
    const rows = [...expand(p, i)].sort(([a], [b]) => a.localeCompare(b));
    const first = rows.filter(([, b], j) => {
      const before = rows[j - 1]?.[1];
      return (
        !["vacation", "birth"].includes(b.kind) &&
        fraction(b) > 0 &&
        (!before ||
          ["vacation", "birth"].includes(before.kind) ||
          fraction(before) !== fraction(b))
      );
    });
    const claim = rows.find(([d, b]) => paid(b, d, hours(a, d)));
    const ten = rows.find(([d, b]) => b.kind === "birth" && hours(a, d));
    for (const [d] of first)
      items.push([
        shift(d, -p.notice),
        a.name + " · Anmäl ledigheten",
        "Start " +
          d +
          ". Meddela arbetsgivaren om period och omfattning. Normalt minst två månader i förväg.",
        "Föräldraledighetslagen",
      ]);
    if (claim) {
      items.push([
        plus(claim[0], 90),
        a.name + " · Ansök om föräldrapenning",
        "Sista beräknade dag för första uttaget. Ansök gärna i förväg och följ upp senare perioder.",
        "Försäkringskassan",
      ]);
      if (a.eligible)
        items.push([
          claim[0],
          a.name + " · Begär föräldralön",
          "Riktmärke vid uttagsstart. Kontrollera ansökningsfrist och intyg i " +
            a.agreement +
            ".",
          "Föräldraledighetslagen",
        ]);
    }
    if (ten)
      items.push([
        plus(ten[0], rule(ten[0]).apply),
        a.name + " · Ansök om 10-dagar",
        "Räknat från första dagen hemma med barnet. Ansök inom tidsfristen även om föräldraskapet inte är bekräftat. Utbetalningen väntar på bekräftelsen. Kontakta Försäkringskassan för en blankett om du inte kan ansöka digitalt i tid.",
        "10-dagar",
      ]);
  });
  return items.sort(([a], [b]) => a.localeCompare(b));
}
