import { shift, diff, weekday, holiday, plus, range } from "./dates";
export const kinds = {
  leave: "Föräldraledig",
  work: "Arbete",
  vacation: "Semester",
  birth: "10-dagar",
  double: "Dubbeldagar",
  free: "Obetald ledighet",
  intro: "Inskolning",
};
export type Kind = keyof typeof kinds;
export type Block = {
  from: string;
  to: string;
  who: number;
  kind: Kind;
  part: number;
  level: "high" | "low" | "none";
  days: "schedule" | "week" | "all" | "few" | "four";
  locked: boolean;
};
export function block(
  who: number,
  from: string,
  to: string,
  kind: Kind,
): Block {
  return {
    from,
    to,
    who,
    kind,
    part: 1,
    level: ["work", "vacation", "free", "birth"].includes(kind)
      ? "none"
      : "high",
    days: "week",
    locked: false,
  };
}
export function insert(blocks: Block[], b: Block) {
  const result = blocks.flatMap((old) => {
    if (old.who !== b.who || old.to < b.from || old.from > b.to) return [old];
    const pieces: Block[] = [];
    if (old.from < b.from) pieces.push({ ...old, to: plus(b.from, -1) });
    if (old.to > b.to) pieces.push({ ...old, from: plus(b.to, 1) });
    return pieces;
  });
  return [...result, b].sort((a, b) => a.from.localeCompare(b.from));
}
export function person(name: string, salary: number) {
  return {
    name,
    household: true,
    other: false,
    grants: [
      { high: 0, low: 0 },
      { high: 0, low: 0 },
    ],
    salary,
    sgi: salary * 12,
    city: "Stockholm",
    taxAdjust: 0,
    wageRelief: 9,
    fpRelief: 2,
    work: 100,
    hours: [8, 8, 8, 8, 8, 0, 0],
    anchor: "2026-01-05",
    red: false,
    agreement: "Exempelavtal",
    supplement: 10,
    top: 90,
    model: "percent",
    maxDays: 120,
    eligible: true,
    qualifies: true,
    deduction: "calendar",
    vacation: 25,
    saved: 5,
    bonus: 0.43,
    usedHigh: 0,
    usedLow: 0,
    priorAbsence: 0,
    yearDays: 260,
  };
}
export type Parent = ReturnType<typeof person>;
export const initial = {
  name: "Exempelplan",
  example: true,
  guardians: 2,
  birthing: 0,
  due: "2027-01-01",
  born: "",
  gradeEnd: "",
  home: "",
  school: "2028-05-01",
  until: "2028-04-30",
  start: "2027-01-01",
  expenses: 36500,
  savings: 85000,
  min: 35000,
  extra: 0,
  childAmount: 1250,
  extraAmount: -1,
  transfer: 0,
  lowTransfer: 0,
  priorDouble: 0,
  priorBirth: 0,
  confirm: true,
  queue: 4,
  notice: 2,
  forecast: 59600,
  parents: [person("Elin", 39500), person("Johan", 45500)],
  done: [] as string[],
  blocks: [
    block(0, "2027-01-01", "2027-06-30", "leave"),
    block(0, "2027-07-01", "2027-07-31", "vacation"),
    block(1, "2027-01-01", "2027-01-18", "birth"),
    block(1, "2027-07-01", "2027-07-31", "vacation"),
    block(1, "2027-08-01", "2028-04-30", "leave"),
  ],
};
export type Plan = typeof initial;
export const birth = (p: Plan) => p.born || p.due;
export function hours(p: Parent, d: string) {
  const i = diff(p.anchor, d);
  return !p.red && holiday(d)
    ? 0
    : p.hours[((i % p.hours.length) + p.hours.length) % p.hours.length];
}
export const fraction = (b: Block) => (b.kind === "work" ? 1 - b.part : b.part);
export const paid = (b: Block, d: string, h: number) =>
  b.level === "none"
    ? 0
    : b.days === "all" ||
        (b.days === "schedule"
          ? h > 0
          : weekday(d) < { week: 5, few: 3, four: 4 }[b.days])
      ? fraction(b)
      : 0;
export function timeline(p: Plan, i: number) {
  const rows: Block[] = [];
  let last = p.start;
  for (const b of p.blocks
    .filter((b) => b.who === i && b.to >= p.start && b.from <= p.until)
    .sort((a, b) => a.from.localeCompare(b.from))) {
    const from = b.from < p.start ? p.start : b.from,
      to = b.to > p.until ? p.until : b.to;
    if (last < from) rows.push(block(i, last, plus(from, -1), "work"));
    rows.push({ ...b, from, to });
    last = plus(to, 1);
  }
  if (last <= p.until) rows.push(block(i, last, p.until, "work"));
  return rows;
}
export function expand(p: Plan, i: number) {
  const map = new Map<string, Block>();
  for (const b of timeline(p, i))
    for (const d of range(b.from, b.to)) map.set(d, b);
  return map;
}

export function newAdult(name = "", other = false): Parent {
  return {
    ...person(name, 0),
    other,
    household: !other,
    agreement: "",
    eligible: false,
    saved: 0,
    vacation: 0,
  };
}

export function usesPlan(p: Plan, i: number) {
  const a = p.parents[i];
  return (
    !!a &&
    (p.blocks.some((b) => b.who === i) ||
      a.usedHigh > 0 ||
      a.usedLow > 0 ||
      a.grants.some((g) => g.high || g.low))
  );
}

export function setGuardians(p: Plan, n: 1 | 2): Plan {
  if (n === 2) {
    if (p.guardians === 2 && p.parents[1]) {
      const parents = [...p.parents];
      parents[1] = { ...parents[1], other: false };
      return { ...p, guardians: 2, parents };
    }
    const [first, ...extra] = p.parents;
    const parents = [first ?? newAdult(), newAdult(), ...extra].map((a, i) =>
      i === 1
        ? { ...a, other: false }
        : i > 1
          ? {
              ...a,
              grants: a.grants.map((g, j) =>
                j === 1 ? { high: 0, low: 0 } : g,
              ) as Parent["grants"],
            }
          : a,
    );
    return {
      ...p,
      guardians: 2,
      parents,
      blocks: p.blocks.map((b) => (b.who >= 1 ? { ...b, who: b.who + 1 } : b)),
    };
  }
  if (p.guardians === 1 || !p.parents[1]) return { ...p, guardians: 1 };
  const [first, _removed, ...rest] = p.parents;
  return {
    ...p,
    guardians: 1,
    parents: [first, ...rest].map((a) => ({
      ...a,
      grants: a.grants.map((g, j) =>
        j === 0 ? g : { high: 0, low: 0 },
      ) as Parent["grants"],
    })),
    birthing:
      p.birthing === 1 ? -1 : p.birthing > 1 ? p.birthing - 1 : p.birthing,
    blocks: p.blocks
      .filter((b) => b.who !== 1)
      .map((b) => (b.who > 1 ? { ...b, who: b.who - 1 } : b)),
    transfer: 0,
    lowTransfer: 0,
  };
}

export function newPlan(start = ""): Plan {
  const school = start ? shift(start, 16) : "";
  return {
    ...initial,
    name: "Min plan",
    example: false,
    parents: [newAdult(), newAdult()],
    birthing: -1,
    due: start,
    start,
    school,
    until: school ? plus(school, -1) : "",
    expenses: 0,
    savings: 0,
    min: 0,
    blocks: [],
    done: [],
  };
}

// Old plans had two guardians and treated the first person as the birth parent.
export function upgrade(p: Plan): Plan {
  return {
    ...initial,
    ...p,
    example: p.example ?? p.name === initial.name,
    parents: p.parents.map((a) => ({ ...person(a.name, a.salary), ...a })),
  };
}

export const sum = (values: number[]) => values.reduce((s, n) => s + n, 0);
export function quotas(p: Plan) {
  const highQuota = p.parents.map((_, i) =>
    i < p.guardians ? 390 / p.guardians : 0,
  );
  const lowQuota = p.parents.map((_, i) =>
    i < p.guardians ? 90 / p.guardians : 0,
  );
  const toOthers = p.parents.slice(0, p.guardians).map(() => 0);
  if (p.guardians === 2) {
    highQuota[0] += p.transfer;
    highQuota[1] -= p.transfer;
    lowQuota[0] += p.lowTransfer;
    lowQuota[1] -= p.lowTransfer;
  }
  p.parents.forEach((a, i) => {
    if (i < p.guardians) return;
    for (let j = 0; j < p.guardians; j++) {
      const { high, low } = a.grants[j];
      highQuota[j] -= high;
      highQuota[i] += high;
      lowQuota[j] -= low;
      lowQuota[i] += low;
      if (a.other) toOthers[j] += high + low;
    }
  });
  return { highQuota, lowQuota, toOthers };
}
