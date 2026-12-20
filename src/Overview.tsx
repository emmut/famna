import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  CalendarDays,
  Wallet,
  Heart,
  CalendarCheck2,
  Info,
  ChevronRight,
  TriangleAlert,
  Lightbulb,
  OctagonAlert,
} from "lucide-react";
import { Button } from "./components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "./components/ui/card";
import { Badge } from "./components/ui/badge";
import { Panel, PanelHeader } from "./components/panel";
import {
  FiguresTable,
  FiguresBody,
  FiguresRow,
  FiguresColumn,
  FiguresLabel,
  FiguresCell,
} from "./components/figures-table";
import { TableHeader } from "./components/ui/table";
import { cn } from "cn";
import { Segments, Modal, num, kr, SourceLink, Select } from "./shared";
import { birth, type Plan } from "./domain/model";
import { months, shift, format, plus, diff } from "./domain/dates";
import { type Result } from "./domain/calculate";
import { base, versions } from "./domain/rules";
import { GlossaryText } from "./GlossaryText";
export type Data = { p: Plan; r: Result };
// Icon tile colors per metric, in the same order as the metric cards.
const tiles = [
  "bg-secondary text-primary",
  "bg-teal/15 text-positive",
  "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  "bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-300",
];
function DateRow({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 border-t py-4 text-caption font-medium">
      {children}
    </div>
  );
}
function DateValue({ children }: { children: ReactNode }) {
  return <b className="ml-auto font-semibold whitespace-nowrap">{children}</b>;
}
export function Metrics({ p, r }: Data) {
  const [info, I] = useState(-1);
  const full = r.series.filter(
    (row) => row.m >= p.start && shift(row.m, 1) <= plus(p.start, r.continuous),
  ).length;
  const len =
    r.continuous === diff(p.start, p.until) + 1 && full === r.series.length;
  const items = [
    {
      label: "Ledighetens längd",
      n: len ? full : r.continuous,
      unit: len ? "månader" : "dagar",
      text: format(p.start) + " – " + format(p.until),
      icon: CalendarDays,
      desc: "Vi räknar kalenderdagar från födseln eller planstart tills alla arbetar helt eller delvis samma dag. Arbetsfria dagar ingår. Kontrollera omsorgen vid skiftarbete.",
    },
    {
      label: "Uppskattat netto",
      n: Math.round(r.avg),
      unit: "kr/mån",
      text:
        (r.avg >= p.expenses ? "+" : "") +
        kr(r.avg - p.expenses) +
        " efter utgifter",
      icon: Wallet,
      desc: "Hushållets genomsnittliga uppskattade netto inklusive barnbidrag under hela planperioden. Även påbörjade månader räknas med full ordinarie lön och fulla utgifter.",
    },
    {
      label: "Dagar kvar",
      n: r.left,
      unit: "dagar",
      text: num(480 - r.left - r.expired) + " av 480 dagar använda",
      icon: CalendarCheck2,
      desc: "Återstående föräldrapenningdagar efter tidigare och planerade uttag för barnet. Delar av dagar räknas om till hela dagar. Särskilda 10-dagar ingår inte.",
    },
    {
      label: "Lediga tillsammans",
      n: r.together,
      unit: "dagar",
      text: "Varav " + num(r.doubles - p.priorDouble) + " dubbeldagar",
      icon: Heart,
      desc: "Kalenderdagar när minst två personer är helt lediga, inklusive semester, 10-dagar och obetald ledighet. Vanliga helger utanför era perioder ingår inte.",
    },
  ];
  return (
    <div className="grid grid-cols-4 gap-4.5 max-xl:gap-3 max-lg:grid-cols-2 max-sm:gap-2.5">
      {items.map(({ label, n, unit, text, icon: Icon }, i) => (
        <Card
          className="min-w-0 gap-3 rounded-2xl border px-5 py-5 shadow-panel ring-0 max-xl:p-4 max-lg:gap-1.75 max-sm:gap-2.25 max-sm:rounded-xl max-sm:p-3.25"
          key={label}
        >
          <CardHeader className="flex items-center gap-2.75 p-0 max-xl:gap-1.75">
            <div
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-lg max-sm:size-6.5 max-sm:rounded-md",
                tiles[i],
              )}
            >
              <Icon className="size-5 max-sm:size-4" />
            </div>
            <CardTitle className="text-sm font-semibold tracking-tight text-label max-xl:text-caption max-sm:text-xs">
              <GlossaryText>{label}</GlossaryText>
            </CardTitle>
            <button
              aria-label={"Om " + label}
              onClick={() => I(i)}
              className="ml-auto text-subtle hover:text-primary max-xs:hidden"
            >
              <Info className="size-4 max-sm:size-3.5" />
            </button>
          </CardHeader>
          <CardContent className="p-0">
            <strong className="block font-display text-3xl leading-tight font-extrabold tracking-tighter max-md:text-2xl max-sm:text-xl">
              {num(n)}{" "}
              <em className="text-xl font-bold tracking-tight not-italic max-md:text-lg max-sm:text-md">
                {unit}
              </em>
            </strong>
            <p
              className={cn(
                "mt-1.25 text-caption max-sm:mt-0.75 max-sm:text-2xs",
                i === 1 && r.avg >= p.expenses && "text-positive",
              )}
            >
              <GlossaryText>{text}</GlossaryText>
            </p>
          </CardContent>
        </Card>
      ))}
      {info >= 0 && (
        <Modal
          title={items[info].label}
          close={() => I(-1)}
          desc={items[info].desc}
        >
          <Button onClick={() => I(-1)}>Stäng</Button>
        </Modal>
      )}
    </div>
  );
}
const personColor = (i: number) =>
  ["var(--teal)", "#cf5274", "#8a63d2", "#3f9c5a"][i] ??
  `hsl(${(i * 137 + 200) % 360} 55% 50%)`;
export function Chart({
  r,
  p,
  go,
  select,
}: { go?: () => void; select?: (i: number) => void } & Data) {
  const [active, A] = useState(-1);
  const [scope, U] = useState(0);
  const rows = scope
    ? r.series.map((s) => ({ ...s, net: s.persons[scope - 1].net }))
    : r.series;
  const expense = scope ? 0 : p.expenses;
  const members = scope
    ? []
    : p.parents
        .map((a, i) => ({ name: a.name, i, household: a.household }))
        .filter((a) => a.household);
  const people = members.length > 1 ? members : [];
  const hi = Math.max(
      ...rows.map((s) => s.net),
      ...people.flatMap(({ i }) => rows.map((s) => s.persons[i].net)),
      expense,
      10000,
    ),
    step = Math.ceil(hi / 40000) * 10000;
  const x = (i: number) => 32 + (i / Math.max(1, rows.length - 1)) * 536,
    y = (n: number) => 168 - (156 * n) / (4 * step);
  const curve = (values: number[]) => {
    let d = "M" + x(0) + " " + y(values[0]);
    values.slice(1).forEach((n, i) => {
      const mid = (x(i) + x(i + 1)) / 2;
      d += ` C${mid} ${y(values[i])} ${mid} ${y(n)} ${x(i + 1)} ${y(n)}`;
    });
    return d;
  };
  const line = curve(rows.map((s) => s.net));
  return (
    <Panel className="lg:col-span-3">
      <PanelHeader>
        <h2>
          {scope ? (
            <>
              {p.parents[scope - 1].name} · <GlossaryText>netto</GlossaryText>
            </>
          ) : (
            <GlossaryText>Hushållets ekonomi</GlossaryText>
          )}
        </h2>
        {go && (
          <Button
            variant="ghost"
            size="sm"
            onClick={go}
            className="gap-1.75 px-0! text-caption font-semibold text-secondary-foreground hover:bg-transparent hover:text-secondary-foreground max-sm:text-xs"
          >
            Visa ekonomi
            <ArrowRight data-icon="inline-end" />
          </Button>
        )}
      </PanelHeader>
      {select && (
        <div className="mt-4 overflow-auto">
          <Segments
            options={["Hushåll", ...p.parents.map((a) => a.name)]}
            value={scope}
            set={U}
            label="Visa inkomst för"
          />
        </div>
      )}
      <div className="mt-4.5 mb-2.75 flex flex-wrap items-center gap-x-5.5 gap-y-2.5 text-xs text-label max-sm:mt-3">
        <span className="flex items-center gap-2">
          <i className="relative h-0.75 w-5 rounded-xs bg-primary after:absolute after:-top-0.5 after:left-1.5 after:size-1.75 after:rounded-full after:bg-primary" />
          <GlossaryText>
            {people.length ? "Netto totalt" : "Nettoinkomst"}
          </GlossaryText>
        </span>
        {people.map(({ name, i }, n) => (
          <span className="flex items-center gap-2" key={i}>
            <i
              className="h-0.75 w-5 rounded-xs"
              style={{ background: personColor(n) }}
            />
            {name}
          </span>
        ))}
        {!scope && (
          <span className="flex items-center gap-2">
            <i className="w-5 border-t-2 border-dashed border-expense" />
            Utgifter
          </span>
        )}
      </div>
      <div className="relative" onMouseLeave={() => A(-1)}>
        <svg
          className="w-full overflow-visible"
          viewBox="0 0 586 202"
          aria-label={
            people.length
              ? "Uppskattat netto totalt och per person samt utgifter per månad"
              : "Uppskattat netto och utgifter per månad"
          }
          role="img"
        >
          <defs>
            <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="var(--primary)" stopOpacity=".25" />
              <stop offset="1" stopColor="var(--primary)" stopOpacity=".015" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((n) => (
            <g key={n}>
              <text
                x="0"
                y={y(n * step) + 4}
                className="fill-muted-foreground text-2xs max-sm:text-md"
              >
                {n ? (step * n) / 1000 + "k" : "0"}
              </text>
              <path
                d={"M32 " + y(n * step) + "H573"}
                stroke="var(--border)"
                strokeDasharray={n ? "3 4" : ""}
              />
            </g>
          ))}
          <path
            d={line + " L" + x(rows.length - 1) + " 168 H32Z"}
            fill="url(#area)"
          />
          {people.map(({ i }, n) => (
            <path
              key={i}
              d={curve(rows.map((s) => s.persons[i].net))}
              stroke={personColor(n)}
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
            />
          ))}
          <path
            d={line}
            stroke="var(--primary)"
            fill="none"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {!scope && (
            <path
              d={"M32 " + y(p.expenses) + "H573"}
              stroke="var(--expense)"
              strokeWidth="2"
              strokeDasharray="6 5"
            />
          )}
          {rows.map(({ net, m }, i) => (
            <g
              key={m}
              onMouseEnter={() => A(i)}
              onClick={() => {
                A(i);
                select?.(i);
              }}
            >
              {rows.length < 30 && (
                <circle
                  cx={x(i)}
                  cy={y(net)}
                  r={active === i ? 5 : 3.3}
                  fill="var(--card)"
                  stroke="var(--primary)"
                  strokeWidth="2"
                />
              )}
              {i % Math.ceil(rows.length / 12) === 0 && (
                <text
                  x={x(i)}
                  y="191"
                  textAnchor="middle"
                  className="fill-muted-foreground text-2xs max-sm:text-md"
                >
                  {months[+m.slice(5, 7) - 1]}
                </text>
              )}
              <rect
                x={x(i) - 268 / rows.length}
                width={536 / rows.length}
                y={0}
                height="185"
                fill="transparent"
              />
            </g>
          ))}
        </svg>
        {active >= 0 && rows[active] && (
          <div
            className="pointer-events-none absolute -top-2.5 rounded-md bg-tooltip px-2.25 py-1.25 text-xs whitespace-nowrap text-white max-sm:left-1/10!"
            style={{ left: Math.min(74, (active / rows.length) * 90) + "%" }}
          >
            {format(rows[active].m, { month: "short", year: "numeric" })} ·{" "}
            {kr(rows[active].net)}
            {people.map(({ name, i }, n) => (
              <span
                className="mt-0.5 flex items-center gap-1.5 opacity-85"
                key={i}
              >
                <i
                  className="size-2 rounded-full"
                  style={{ background: personColor(n) }}
                />
                {name} · {kr(rows[active].persons[i].net)}
              </span>
            ))}
          </div>
        )}
      </div>
    </Panel>
  );
}
export function Split({ p, r, open }: Data & { open: () => void }) {
  const used = r.high.map((v, i) => v + r.low[i]),
    sum = used.reduce((s, n) => s + n, 0),
    percent = used.map((v) => Math.round((100 * v) / (sum || 1)));
  const color = (i: number) =>
    ["var(--primary)", "var(--teal)", "#e38a36", "#cf5274"][i] ??
    `hsl(${(i * 137) % 360} 65% 48%)`;
  let offset = 0;
  const gradient = used.map((n, i) => {
    const start = offset;
    offset += (100 * n) / (sum || 1);
    return `${color(i)} ${start}% ${offset}%`;
  });
  return (
    <Panel className="flex flex-col lg:col-span-2">
      <PanelHeader>
        <h2>Fördelning av dagar</h2>
        <Button
          variant="ghost"
          size="sm"
          onClick={open}
          className="gap-1.75 px-0! text-caption font-semibold text-secondary-foreground hover:bg-transparent hover:text-secondary-foreground max-sm:text-xs"
        >
          Detaljer
          <ArrowRight data-icon="inline-end" />
        </Button>
      </PanelHeader>
      <div className="flex flex-1 items-center justify-evenly pt-6 pb-1.5">
        <div
          className="flex aspect-square w-1/2 max-w-49 items-center justify-center rounded-full"
          style={{
            background: sum
              ? `conic-gradient(${gradient.join(",")})`
              : "var(--border)",
          }}
        >
          <div className="flex aspect-square w-3/4 flex-col items-center justify-center rounded-full bg-card text-xs text-muted-foreground">
            <strong className="font-display text-3xl font-extrabold tracking-tighter text-foreground">
              {num(sum)}
            </strong>
            använda dagar
          </div>
        </div>
        <div className="w-2/5 max-sm:w-1/2">
          {p.parents.map((a, i) => (
            <div
              key={i}
              className="flex flex-wrap items-center justify-between gap-1.25 py-4 not-first:border-t"
            >
              <strong className="min-w-0 flex-1 truncate text-md font-semibold max-sm:text-caption">
                <i
                  className="mr-2.25 inline-block size-2.5 rounded-full"
                  style={{ background: color(i) }}
                />
                {a.name}
              </strong>
              <b className="text-md font-semibold max-sm:text-caption">
                {percent[i]} %
              </b>
              <p className="basis-full pl-5 text-caption">
                {num(used[i])} dagar
              </p>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}
export function Balances({ p, r }: Data) {
  return (
    <>
      <FiguresTable>
        <TableHeader>
          <FiguresRow>
            <FiguresColumn>Dagstyp</FiguresColumn>
            {p.parents.map((a, i) => (
              <FiguresColumn key={i}>{a.name}</FiguresColumn>
            ))}
          </FiguresRow>
        </TableHeader>
        <FiguresBody>
          {[
            "Sjukpenningnivå",
            "Lägstanivå",
            "Betald semester",
            "Ledig tid i planen",
          ].map((s, j) => (
            <FiguresRow key={s}>
              <FiguresLabel>
                <GlossaryText>{s}</GlossaryText>
              </FiguresLabel>
              {p.parents.map((a, i) => (
                <FiguresCell key={i}>
                  {j === 3
                    ? num(r.leave[i]) + " dagar"
                    : num([r.high, r.low, r.vac][j][i]) +
                      " / " +
                      num(
                        [r.highQuota[i], r.lowQuota[i], a.vacation + a.saved][
                          j
                        ] - [r.high, r.low, r.vac][j][i],
                      )}
                </FiguresCell>
              ))}
            </FiguresRow>
          ))}
        </FiguresBody>
      </FiguresTable>
      <p className="text-caption">
        <GlossaryText>
          Använt / kvar inklusive tidigare uttag och överföringar. Ledig tid
          visas i hela dagars motsvarighet, inklusive semester. Efter
          fyraårsdagen gäller det gemensamma taket före individuella saldon.
        </GlossaryText>
      </p>
      <p className="text-caption">
        <GlossaryText>
          {num(r.left)} föräldrapenningdagar kvar tillsammans ·{" "}
          {num(10 - r.ten)} av 10 dagar vid födseln kvar · {num(r.doubles)}{" "}
          dubbeldagar använda.
        </GlossaryText>
      </p>
    </>
  );
}
export function Review({
  p,
  r,
  stacked = false,
}: Data & { stacked?: boolean }) {
  const dob = birth(p);
  return (
    <div
      className={cn("grid gap-5.5 max-xl:gap-4", !stacked && "lg:grid-cols-5")}
      id="granskning"
    >
      <Panel className={cn(!stacked && "lg:col-span-3")}>
        <h2 className="mb-4">Kontroll av planen</h2>
        {["Ogiltig", "Risk", "Tips"]
          .flatMap((s) => r.warnings.filter((w) => w.severity === s))
          .map(({ severity, d, title, action, source }) => (
            <details key={title} className="group/details border-t py-4">
              <summary className="flex items-center gap-2.5 text-caption font-medium max-md:flex-wrap">
                {severity === "Tips" ? (
                  <Lightbulb className="size-4 shrink-0 text-primary" />
                ) : severity === "Risk" ? (
                  <TriangleAlert className="size-4 shrink-0 text-primary" />
                ) : (
                  <OctagonAlert className="size-4 shrink-0 text-primary" />
                )}
                <Badge
                  variant={severity === "Ogiltig" ? "destructive" : "secondary"}
                >
                  {severity}
                </Badge>
                <span>
                  <GlossaryText>{title}</GlossaryText>
                </span>
                <ChevronRight className="ml-auto size-4 shrink-0 text-primary group-open/details:rotate-90" />
              </summary>
              <p className="my-2 text-caption">
                {format(d)} · <GlossaryText>{action}</GlossaryText>{" "}
                <SourceLink name={source} />
              </p>
            </details>
          ))}
        {!r.warnings.length && (
          <p>Inga problem hittades i de kontroller som ingår.</p>
        )}
      </Panel>
      <Panel className={cn(!stacked && "lg:col-span-2")}>
        <h2 className="mb-4">Viktiga datum</h2>
        {[
          [dob, p.born ? "Födelsedatum" : "Beräknad födsel"],
          [shift(dob, 12), "SGI-skyddet ändras"],
          [shift(dob, 15), "Dubbeldagar upphör"],
          [p.school, "Önskad förskolestart"],
          [shift(dob, 18), "Rätten till hel ledighet ändras"],
          [shift(dob, 48), "Högst 96 dagar får sparas"],
          ...versions
            .filter((v) => v.from > p.start && v.from <= p.until)
            .map((v) => [v.from, "Ny regelversion"]),
        ]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([d, s]) => (
            <DateRow key={s + d}>
              <span>
                <GlossaryText>{s}</GlossaryText>
              </span>
              <DateValue>{format(d)}</DateValue>
            </DateRow>
          ))}
      </Panel>
    </div>
  );
}
export function Finance({ p, r }: Data) {
  const [i, I] = useState(0),
    row = r.series[i] ?? r.series[0],
    persons = row.persons;
  const labels = {
    ordinary: "Ordinarie lön",
    deduction: "Löneavdrag",
    benefit: "Föräldrapenning inkl. 10-dagar",
    supplement: "Föräldralön",
    vacation: "Semesterlön inkl. tillägg",
    withheld: "Uppskattad skatt",
    child: "Barnbidrag",
    net: "Nettoinkomst",
  };
  return (
    <>
      <div className="grid gap-5.5 max-xl:gap-4 lg:grid-cols-5">
        <Chart p={p} r={r} select={I} />
        <Panel className="lg:col-span-2">
          <h2 className="mb-4">Hela perioden</h2>
          {Object.entries({
            "Netto totalt": r.total,
            "Inkomstbortfall netto": r.loss,
            "Utgifter totalt": p.expenses * r.series.length,
            "Förändring av sparande": r.saved - p.savings,
            "Sparande vid slut": r.saved,
          }).map(([k, v]) => (
            <DateRow key={k}>
              <span>
                <GlossaryText>{k}</GlossaryText>
              </span>
              <DateValue>{kr(v)}</DateValue>
            </DateRow>
          ))}
        </Panel>
      </div>
      <Panel>
        <PanelHeader className="max-sm:flex-wrap">
          <h2>
            <GlossaryText>Månadskalkyl</GlossaryText>
          </h2>
          <Select
            hideLabel
            className="w-50"
            label="Månad"
            v={String(i)}
            set={(v) => I(+v)}
            options={Object.fromEntries(
              r.series.map((s, i) => [
                i,
                format(s.m, { month: "long", year: "numeric" }),
              ]),
            )}
          />
        </PanelHeader>
        <FiguresTable>
          <TableHeader>
            <FiguresRow>
              <FiguresColumn>Uppskattning</FiguresColumn>
              {p.parents.map((a, j) => (
                <FiguresColumn key={j}>
                  {a.name}
                  {!a.household && " *"}
                </FiguresColumn>
              ))}
              <FiguresColumn>Hushåll</FiguresColumn>
            </FiguresRow>
          </TableHeader>
          <FiguresBody>
            {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
              <FiguresRow key={k}>
                <FiguresLabel>
                  <GlossaryText>{labels[k]}</GlossaryText>
                </FiguresLabel>
                {[
                  ...persons.map((a) => a[k]),
                  persons.reduce(
                    (s, a, j) => (p.parents[j].household ? s + a[k] : s),
                    0,
                  ),
                ].map((v, j) => (
                  <FiguresCell key={j}>
                    {kr(["withheld", "deduction"].includes(k) ? -v : v)}
                  </FiguresCell>
                ))}
              </FiguresRow>
            ))}
            {Object.entries({
              Utgifter: -p.expenses,
              "Månadens resultat": row.delta,
              "Ackumulerat sparande": row.saved,
              "Bortfall mot ordinarie arbete": row.loss,
            }).map(([k, v]) => (
              <FiguresRow key={k}>
                <FiguresLabel
                  colSpan={k.startsWith("Bortfall") ? 1 : persons.length + 1}
                >
                  <GlossaryText>{k}</GlossaryText>
                </FiguresLabel>
                {k.startsWith("Bortfall") &&
                  persons.map((a, j) => (
                    <FiguresCell key={j}>
                      {kr(a.normal + a.child - a.net)}
                    </FiguresCell>
                  ))}
                <FiguresCell>{kr(v)}</FiguresCell>
              </FiguresRow>
            ))}
          </FiguresBody>
        </FiguresTable>
        {p.parents.some((a) => !a.household) && (
          <p className="my-2 text-caption">
            * Visas separat och ingår inte i hushållets totalsumma.
          </p>
        )}
        <details className="border-y py-3.5">
          <summary className="font-semibold">Så räknar vi</summary>
          <p className="my-2 text-caption">
            <GlossaryText>
              Beloppen är uppskattningar före avstämning med arbetsgivare och
              myndighet. Planen räknar hela budgetmånader, även vid delvis
              planerad månad. Bidrag fördelas på vårdnadshavarna från månaden
              efter födseln.
            </GlossaryText>
          </p>
          <p className="my-2 text-caption">
            <GlossaryText>
              En hel sjukpenningdag beräknas som 0,8 × 0,97 × SGI / 365 med ett
              SGI-tak på {kr(10 * base(p, row.m))}. Grundnivån är 250 kr,
              lägstanivån 180 kr. För 10-dagar används 7,5 prisbasbelopp och
              angivna årsarbetsdagar.
            </GlossaryText>
          </p>
          <p className="my-2 text-caption">
            <GlossaryText>
              Löneavdrag följer andelen kalenderdagar eller schematimmar.
              Semester och 10-dagar följer alltid schemat. Semester återför
              avdraget med ett tillägg. Föräldralön följer angivet avtal per
              ersatt dag, med årsbelopp delat med 365.
            </GlossaryText>
          </p>
          {p.parents.map((a, j) => (
            <p key={j} className="my-2 text-caption">
              {a.name} · skatt på lön{" "}
              {num(Math.max(0, persons[j].rate - a.wageRelief))} %, ersättning{" "}
              {num(Math.max(0, persons[j].rate - a.fpRelief))} %. Kommun och
              region enligt SCB med egen justering, minus {a.wageRelief}{" "}
              respektive {a.fpRelief} procentenheter som förenklad schablon.
              Ingen separat statlig skatt. 2026 års skattesats används även före
              2026 och 2027 års därefter.
            </p>
          ))}
          <SourceLink name="SCB, skattesatser" />{" "}
          <SourceLink name="Försäkringskassan" />
        </details>
      </Panel>
    </>
  );
}
