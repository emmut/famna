import {
  birth,
  block,
  insert,
  expand,
  hours,
  paid,
  type Block,
  type Plan,
} from "./model";
import { diff, plus, shift, format } from "./dates";
import { calculate, type Result } from "./calculate";
export const goals = [
  "Sammanhängande ledighet",
  "Disponibel inkomst",
  "Tid tillsammans",
  "Jämn fördelning",
  "Föräldralön",
  "Sparade dagar",
  "Balans",
];
export type Constraints = {
  goals: number[];
  together: number;
  reserve: number;
  protect: boolean;
};
export const defaults: Constraints = {
  goals: [6],
  together: 0,
  reserve: 0,
  protect: true,
};
export const balance = (r: Result) =>
  1 - Math.abs(r.leave[0] - r.leave[1]) / Math.max(1, r.leave[0] + r.leave[1]);
// Only change unlocked single-parent withdrawals after the shared qualifying period.
function useLowDays(plan: Plan, r: Result) {
  let over = Math.ceil(r.high[0] + r.high[1] - 390);
  if (over <= 0 || over > 90 || r.left < 0) return plan;
  let blocks = plan.blocks;
  const room = r.low.map((n) => 45 - n);
  for (const i of [1, 0]) {
    const map = expand(plan, i);
    for (const b of [...new Set(map.values())].reverse()) {
      if (b.locked || b.kind !== "leave" || b.level !== "high" || b.part !== 1)
        continue;
      let from = "";
      for (
        let d = b.to;
        d >= b.from && over > 0 && room[i] > 0;
        d = plus(d, -1)
      ) {
        if (!paid(b, d, hours(plan.parents[i], d))) continue;
        over--;
        room[i]--;
        from = d;
      }
      if (from) blocks = insert(blocks, { ...b, from, level: "low" });
    }
  }
  return { ...plan, blocks };
}
export function alternatives(p: Plan, c: Constraints) {
  const start = [birth(p), p.start].sort()[1],
    last = [p.until, plus(p.school, -1)].sort()[0];
  const duration = diff(start, last) + 1;
  if (duration <= 0) return [];
  const locks = p.blocks.filter((b) => b.locked);
  const candidates: { plan: Plan; r: Result; score: number }[] = [];
  function consider(plan: Plan, auto: boolean) {
    let r = calculate(plan);
    if (auto) {
      const adjusted = useLowDays(plan, r);
      if (adjusted !== plan) {
        plan = adjusted;
        r = calculate(plan);
      }
      const transfer = Math.min(
        105,
        Math.max(
          -105,
          Math.max(0, r.high[0] - 195) - Math.max(0, r.high[1] - 195),
        ),
      );
      if (transfer !== plan.transfer) {
        plan = { ...plan, transfer };
        r = calculate(plan);
      }
    }
    if (r.warnings.some((w) => w.title === "Båda arbetar före förskolestart"))
      return;
    if (
      r.invalid ||
      r.below ||
      r.together < c.together ||
      r.left < c.reserve ||
      (c.protect && r.warnings.some((w) => w.source === "SGI"))
    )
      return;
    if (
      candidates.some(
        (x) =>
          x.r.total === r.total &&
          x.r.together === r.together &&
          x.r.left === r.left,
      )
    )
      return;
    candidates.push({ plan, r, score: 0 });
  }
  consider({ ...p, name: "Nuvarande plan" }, false);
  for (const ratio of [0.5, 0.35, 0.65, 0.25, 0.75]) {
    for (const mode of [
      "week",
      "few",
      "four",
      "all",
      "none",
      "together",
      "vacation",
      "long",
      "low",
      "mix",
      "overlap",
      "special",
    ]) {
      let blocks: Block[] = [];
      const end = mode === "long" ? p.until : last;
      const split = plus(start, Math.floor(duration * ratio));
      const together =
        mode === "together" || mode === "mix"
          ? Math.floor(Math.min(60 - p.priorDouble, duration * 0.25))
          : 0;
      const unpaidUntil = shift(birth(p), 12);
      function add(who: number, from: string, to: string, days: Block["days"]) {
        if (to < from) return;
        if (
          from < unpaidUntil &&
          to >= unpaidUntil &&
          ["few", "four", "none", "together"].includes(mode)
        ) {
          add(who, from, plus(unpaidUntil, -1), days);
          add(who, unpaidUntil, to, "week");
          return;
        }
        const free = mode === "none" && from < unpaidUntil;
        blocks.push({ ...block(who, from, to, free ? "free" : "leave"), days });
      }
      const freq =
        mode === "together"
          ? "four"
          : mode === "few" || mode === "four" || mode === "all"
            ? mode
            : "week";
      add(0, start, plus(split, -1), freq);
      add(1, split, end, freq);
      if (together > 0)
        for (const i of [0, 1])
          blocks = insert(blocks, {
            ...block(i, start, plus(start, together - 1), "double"),
            days: mode === "mix" ? "schedule" : "all",
          });
      if (mode === "overlap") {
        const n = Math.min(
          diff(start, split),
          diff(start, unpaidUntil),
          Math.max(c.together, 45),
        );
        if (n > 0)
          blocks = insert(blocks, block(1, start, plus(start, n - 1), "free"));
      }
      if (mode === "special" && start === birth(p) && !p.priorBirth) {
        let count = 0;
        for (let d = start; d < split && diff(start, d) <= 60; d = plus(d, 1)) {
          if (hours(p.parents[1], d) && ++count === 10) {
            blocks = insert(blocks, block(1, start, d, "birth"));
            break;
          }
        }
      }
      if (mode === "vacation") {
        const count =
          Math.floor(
            Math.min(...p.parents.map((a) => a.vacation + a.saved), 20) / 5,
          ) * 7;
        if (count && diff(split, end) >= count)
          for (const i of [0, 1])
            blocks = insert(
              blocks,
              block(i, split, plus(split, count - 1), "vacation"),
            );
      }
      if (mode === "low" && duration > 310)
        blocks = insert(blocks, {
          ...block(1, plus(end, -41), end, "leave"),
          level: "low",
        });
      for (const lock of locks) blocks = insert(blocks, lock);
      const label = {
        week: "Fem dagar",
        four: "Fyra dagar",
        few: "Tre dagar",
        none: "Spara dagar",
        all: "Hel vecka",
        together: "Tillsammans",
        vacation: "Gemensam semester",
        long: "Längre ledighet",
        low: "Lägstanivå",
        special: "10-dagar",
        overlap: "Obetald överlappning",
        mix: "Dubbeldagar på arbetstid",
      }[mode];
      consider(
        {
          ...p,
          name:
            label +
            " · byte " +
            format(split, { day: "numeric", month: "short" }),
          blocks,
        },
        true,
      );
    }
  }
  const metrics = (r: Result) => [
    r.continuous,
    r.total,
    r.together,
    balance(r),
    r.supplement,
    r.left,
  ];
  const cols = goals
    .slice(0, 6)
    .map((_, i) => candidates.map((x) => metrics(x.r)[i]));
  for (const x of candidates) {
    const scores = metrics(x.r).map(
      (v, i) =>
        (v - Math.min(...cols[i])) /
        (Math.max(...cols[i]) - Math.min(...cols[i]) || 1),
    );
    scores.push(scores.reduce((s, n) => s + n, 0) / 6);
    x.score = c.goals.reduce((s, g) => s + scores[g], 0) + 0.001 * scores[6];
  }
  return candidates.sort((a, b) => b.score - a.score).slice(0, 6);
}
