import test from "node:test";
import assert from "node:assert/strict";
import {
  calculate,
  benefit,
  checklist,
  allowance,
  municipalities,
  taxRate,
} from "../src/domain/calculate";
import {
  block,
  hours,
  initial,
  newAdult,
  newPlan,
  setGuardians,
  upgrade,
  insert,
  timeline,
  type Plan,
} from "../src/domain/model";
import { holiday, shift, weekday, plus } from "../src/domain/dates";
import { rule } from "../src/domain/rules";
import { alternatives, defaults } from "../src/domain/optimize";
function setup(start: string, until = start): Plan {
  const p = structuredClone(initial);
  return {
    ...p,
    start,
    until,
    due: "2025-01-01",
    blocks: [block(0, start, until, "leave")],
  };
}
const issue = (p: Plan, title: string) =>
  calculate(p).warnings.some((w) => w.title.includes(title));
test("månadsslut, skottår och veckodagar", () => {
  assert.equal(shift("2024-02-29", 12), "2025-02-28");
  assert.equal(shift("2027-01-31", 1), "2027-02-28");
  assert.equal(weekday("2027-01-04"), 0);
});
test("röda dagar och rullande skift", () => {
  for (const d of [
    "2026-04-03",
    "2026-04-06",
    "2026-05-14",
    "2026-06-20",
    "2026-10-31",
    "2026-12-25",
  ])
    assert(holiday(d), d);
  assert(!holiday("2026-06-19"));
  const a = {
    ...initial.parents[0],
    hours: [12, 12, 0, 0],
    anchor: "2026-01-01",
  };
  assert.equal(hours(a, "2026-01-01"), 0);
  assert.equal(hours({ ...a, red: true }, "2026-01-01"), 12);
  assert.equal(hours(a, "2025-12-31"), 0);
  assert.equal(hours(a, "2026-01-05"), 12);
});
test("SGI vid ett år och rätten till hel ledighet vid 18 månader", () => {
  for (const [d, sgi, right] of [
    ["2025-12-31", false, false],
    ["2026-01-02", true, false],
    ["2026-06-30", true, false],
    ["2026-07-01", true, true],
  ] as const) {
    const p = setup(d);
    p.blocks = [block(0, d, d, "free")];
    assert.equal(issue(p, "SGI kan"), sgi);
    assert.equal(issue(p, "rätten"), right);
  }
});
test("fem dagar även över röd dag och årsskifte", () => {
  const p = setup("2025-12-29", "2026-01-04");
  assert.equal(calculate(p).high[0], 5);
  assert(!issue(p, "SGI kan"));
  p.blocks[0].days = "schedule";
  assert(issue(p, "SGI kan"));
});
test("deltid ger deldagar och motsvarande löneavdrag", () => {
  const p = setup("2026-02-01", "2026-02-28");
  p.blocks[0].part = 0.25;
  const r = calculate(p);
  assert.equal(r.high[0], 5);
  assert.equal(r.series[0].persons[0].deduction, 9875);
  assert(!issue(p, "SGI kan"));
  p.blocks[0] = {
    ...block(0, p.start, p.until, "work"),
    part: 0.75,
    level: "high",
  };
  assert.equal(calculate(p).total, r.total);
});
test("nya arbetsfria regler från april 2025", () => {
  for (const d of ["2025-03-29", "2025-04-05"]) {
    const p = setup(d);
    p.parents[1].usedHigh = 180;
    p.blocks[0].days = "all";
    p.blocks[0].level = "low";
    assert.equal(issue(p, "arbetsfri"), d >= "2025-04-01");
  }
  const p = setup("2026-04-02", "2026-04-06");
  p.blocks[0].days = "all";
  assert(!issue(p, "arbetsfri"));
});
test("180 dagar före lägstanivå, kvalificering och tak", () => {
  const p = setup("2025-03-25");
  p.blocks[0].level = "low";
  p.parents[0].usedHigh = 179;
  assert(issue(p, "lägstanivå"));
  p.parents[0].usedHigh = 180;
  assert(!issue(p, "lägstanivå"));
  assert.equal(benefit(999999, 592000, false, 179), 250);
  assert.equal(benefit(999999, 592000, false, 180), 1259);
  assert.equal(benefit(0, 592000, true, 0), 250);
});
test("versionsdatum för 10-dagar och prisbasbelopp", () => {
  assert.equal(rule("2026-03-31").apply, 90);
  assert.equal(rule("2026-04-01").apply, 30);
  assert.equal(rule("2025-12-31").base, 58800);
  assert.equal(rule("2026-01-01").base, 59200);
  assert.equal(rule("2024-06-30").doubles, 30);
  assert.equal(rule("2024-07-01").doubles, 60);
  const ten = checklist(initial).find(([, t]) => t.includes("10-dagar"));
  assert(ten);
  assert.equal(ten[0], "2027-02-03");
  assert.match(
    ten[2],
    /Ansök inom tidsfristen även om föräldraskapet inte är bekräftat/,
  );
  assert.match(ten[2], /Utbetalningen väntar på bekräftelsen/);
  assert.match(ten[2], /blankett/);
  assert.equal(ten[3], "10-dagar");
});
test("dubbeldagar upphör på dagen vid 15 månader", () => {
  for (const d of ["2026-03-31", "2026-04-01"]) {
    const p = setup(d);
    p.blocks = [0, 1].map((i) => block(i, d, d, "double"));
    assert.equal(calculate(p).invalid, d === "2026-04-01");
    p.blocks[1].part = 0.5;
    assert(issue(p, "matchande"));
  }
});
test("fyraårstak och reserverade dagar", () => {
  const p = setup("2029-01-01");
  p.transfer = 106;
  assert(issue(p, "överföring"));
  assert.equal(calculate(p).left, 95);
});
test("perioddelning bevarar omgivande dagar", () => {
  const p = setup("2026-01-01", "2026-01-31");
  p.blocks = insert(p.blocks, block(0, "2026-01-10", "2026-01-11", "vacation"));
  assert.deepEqual(
    timeline(p, 0).map((b) => b.to),
    ["2026-01-09", "2026-01-11", "2026-01-31"],
  );
});
test("kommun, bidrag och budget räknas likadant vid upprepning", () => {
  assert.equal(municipalities.length, 290);
  assert.equal(taxRate(initial.parents[0], "2026-06-01"), 30.55);
  assert.equal(allowance(3, initial), 4480);
  const a = calculate(initial);
  assert.equal(a.series[0].child, 0);
  assert.equal(a.series[1].child, 1250);
  assert.equal(
    a.saved,
    initial.savings + a.total - initial.expenses * a.series.length,
  );
  assert.equal(a.total, calculate(structuredClone(initial)).total);
  assert(!a.invalid);
});
test("optimering bevarar lås, period, lägsta inkomst, saldo och modellens hårda villkor", () => {
  const p = structuredClone(initial);
  const lock = block(0, p.start, plus(p.start, 30), "leave");
  lock.locked = true;
  p.blocks = insert(p.blocks, lock);
  const list = alternatives(p, { ...defaults, goals: [1, 3], reserve: 50 });
  assert(list.length > 1);
  for (const { plan, r } of list) {
    assert.equal(plan.start, p.start);
    assert.equal(plan.until, p.until);
    assert.deepEqual(
      plan.blocks.find((b) => b.locked),
      lock,
    );
    assert.equal(r.invalid, false);
    assert(!r.below);
    assert(r.left >= 50);
  }
});
test("byte av arbetsschema påverkar timavdrag och inte kalenderavdrag", () => {
  const p = setup("2026-03-01", "2026-03-31");
  p.blocks = [block(0, "2026-03-02", "2026-03-02", "free")];
  const daily = calculate(p).series[0].persons[0].deduction;
  p.parents[0].deduction = "hours";
  const hourly = calculate(p).series[0].persons[0].deduction;
  assert.equal(daily, Math.round(p.parents[0].salary / 31));
  assert.equal(hourly, Math.round(p.parents[0].salary / 22));
});
test("begränsad föräldralön och betald semester", () => {
  const p = setup("2026-03-01", "2026-03-31");
  Object.assign(p.parents[0], { model: "fixed", supplement: 300, maxDays: 5 });
  assert.equal(calculate(p).supplement, 1500);
  p.blocks = [block(0, p.start, p.until, "vacation")];
  const r = calculate(p);
  assert.equal(r.vac[0], 22);
  assert.equal(r.high[0], 0);
  assert.equal(
    r.series[0].persons[0].vacation,
    Math.round(39500 * (1 + 22 * 0.0043)),
  );
});
test("10-dagar gäller rätt person och inom 60 dagar från hemkomsten", () => {
  const p = setup("2025-03-05");
  p.blocks = [block(1, p.start, p.until, "birth")];
  assert(issue(p, "10-dagar"));
  p.home = "2025-01-05";
  assert(!issue(p, "10-dagar"));
  p.blocks[0].who = 0;
  assert(issue(p, "10-dagar"));
});
test("tre perioder per kalenderår över årsskiftet", () => {
  const p = setup("2026-01-01", "2027-01-31");
  p.blocks = ["2026-03-09", "2026-05-12", "2026-09-11", "2027-01-04"].map((d) =>
    block(0, d, d, "leave"),
  );
  assert(!issue(p, "tre ledighetsperioder"));
  p.blocks.push(block(0, "2026-11-02", "2026-11-02", "leave"));
  assert(issue(p, "tre ledighetsperioder"));
});
test("sista dag i årskurs fem, faktisk födsel och 12-årsdagen", () => {
  const p = setup("2037-01-05");
  p.gradeEnd = "2036-06-10";
  assert(calculate(p).invalid);
  p.born = "2025-01-08";
  assert(!calculate(p).invalid);
});
test("optimering efter gemensam tid håller budget och täcker första året", () => {
  const best = alternatives(initial, {
    ...defaults,
    goals: [2],
    together: 55,
  })[0];
  assert(best.r.together >= 55);
  assert(best.r.continuous >= 365);
  assert(!best.r.below);
});

test("äldre sparade planer får standardroller och behåller namn, ekonomi och perioder", () => {
  const legacy = JSON.parse(JSON.stringify(initial));
  for (const k of ["example", "guardians", "birthing"]) delete legacy[k];
  legacy.parents[1].name = "Nora";
  for (const a of legacy.parents)
    for (const k of ["grants", "other", "household"]) delete a[k];
  const p = upgrade(legacy);
  assert.equal(p.parents[1].name, "Nora");
  assert.deepEqual(p.blocks, initial.blocks);
  assert.equal(calculate(p).total, calculate(initial).total);
  assert.deepEqual(upgrade(p), p);
});
test("ny plan och ensam vårdnad utan dubblerade dagar eller bidrag", () => {
  const p = newPlan("2026-01-05");
  assert(
    p.parents.every((a) => !a.name && !a.salary && !a.saved && !a.agreement),
  );
  assert.deepEqual(p.blocks, []);
  p.parents = [newAdult("Jo")];
  p.guardians = 1;
  p.blocks = [block(0, p.start, p.start, "leave")];
  const r = calculate(p);
  assert.deepEqual(r.highQuota, [390]);
  assert.deepEqual(r.lowQuota, [90]);
  assert.equal(r.series[1].persons[0].child, 1250);
  assert.equal(r.left, 479);
  assert.equal(r.together, 0);
  assert(!r.invalid);
  const rows = alternatives(p, defaults);
  assert(rows.length > 1);
  assert(
    rows.every(
      (x) =>
        Number.isFinite(x.score) && x.plan.blocks.every((b) => b.who === 0),
    ),
  );
  p.parents.push(newAdult("Nilo", true));
  p.parents[1].grants[0].high = 90;
  assert(!calculate(p).invalid);
  p.parents[1].grants[0].low = 1;
  assert(calculate(p).invalid);
});
test("ensamstående familj kan väljas med två vuxna och behåller enbart den första vårdnadshavaren", () => {
  const p = structuredClone(initial);
  p.parents.push(newAdult("Noor", true));
  p.parents[2].grants[0].high = 10;
  p.parents[2].grants[1].low = 5;
  p.blocks.push(block(2, p.start, p.start, "leave"));
  p.transfer = 20;
  p.lowTransfer = 10;
  p.birthing = 2;
  const single = setGuardians(p, 1);
  assert.equal(single.guardians, 1);
  assert.deepEqual(
    single.parents.map((a) => a.name),
    ["Elin", "Noor"],
  );
  assert.equal(single.parents[0].grants.length, 2);
  assert.equal(single.birthing, 1);
  assert.equal(single.transfer, 0);
  assert.equal(single.lowTransfer, 0);
  assert.equal(
    single.blocks.some((b) => b.who === 1 && b.kind === "birth"),
    false,
  );
  assert.equal(
    single.blocks.some((b) => b.who === 1 && b.kind === "leave"),
    true,
  );
  assert.equal(single.parents[1].grants[0].high, 10);
  assert.deepEqual(single.parents[1].grants[1], { high: 0, low: 0 });
  const two = setGuardians(single, 2);
  assert.equal(two.guardians, 2);
  assert.equal(two.parents.length, 3);
  assert.equal(two.parents[1].name, "");
  assert.equal(two.parents[2].name, "Noor");
  assert.equal(
    two.blocks.some((b) => b.who === 2 && b.kind === "leave"),
    true,
  );
  assert.equal(setGuardians(single, 1).parents.length, 2);
});
test("överlåtelser summeras per givare och skapar inga extra dagar", () => {
  const p = setup("2026-06-01");
  const a = newAdult("Sam", true),
    b = newAdult("Kim", true);
  p.parents.push(a, b);
  a.grants[0] = { high: 30, low: 10 };
  b.grants[0].high = 5;
  a.grants[1].high = 45;
  let r = calculate(p);
  assert(!r.invalid);
  assert.equal(r.left, 479);
  assert.deepEqual(r.highQuota, [160, 150, 75, 5]);
  assert.deepEqual(r.lowQuota, [35, 45, 10, 0]);
  b.grants[0].low = 1;
  assert(issue(p, "För många dagar till närstående"));
  b.other = false;
  assert(!calculate(p).invalid);
  b.grants[0].high = 76;
  assert(issue(p, "För stor överföring"));
});
test("dubbeldagar till valfritt par, tre samtidiga uttag är ogiltiga", () => {
  const p = setup("2026-01-05");
  p.parents.push(newAdult("Amal", true));
  p.parents[2].grants[0].high = 1;
  p.blocks = [1, 2].map((i) => block(i, p.start, p.until, "double"));
  const r = calculate(p);
  assert(!r.invalid);
  assert.equal(r.doubles, 1);
  assert.equal(r.together, 1);
  assert.equal(r.left, 478);
  p.blocks.push(block(0, p.start, p.until, "double"));
  assert(issue(p, "matchande"));
});
test("separat ekonomi, överlåtelsegränsen i juli 2024 och vald födande", () => {
  const p = setup("2024-06-28", "2024-07-01");
  p.due = p.start;
  const a = newAdult("Lin", true);
  p.parents.push(a);
  a.salary = 31000;
  a.grants[0].high = 10;
  p.blocks = [block(2, p.start, p.start, "leave")];
  assert(issue(p, "För tidig överlåtelse"));
  p.blocks = [block(2, p.until, p.until, "leave")];
  const r = calculate(p);
  assert(!r.invalid);
  assert.equal(r.series[1].persons[2].child, 0);
  a.household = true;
  assert.equal(
    calculate(p).total - r.total,
    r.series.reduce((s, m) => s + m.persons[2].net, 0),
  );
  p.birthing = 1;
  p.blocks = [block(0, p.start, p.start, "birth")];
  assert(!calculate(p).invalid);
  p.blocks[0].who = 1;
  assert(calculate(p).invalid);
});
test("optimering delar ledigheten med en tredje person inom given tilldelning", () => {
  const p = newPlan("2026-01-05");
  p.parents = [newAdult("Kim"), newAdult("Jon"), newAdult("Sol", true)];
  p.parents[2].grants[0].high = 40;
  p.until = "2026-04-04";
  const rows = alternatives(p, { ...defaults, goals: [3] });
  assert(rows[0].r.leave.every((n) => n > 0));
  assert(rows.every(({ r }) => !r.invalid && r.high[2] <= 40));
});
