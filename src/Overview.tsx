import { useState, type CSSProperties } from "react";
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
import { Segments, Modal, num, kr, SourceLink, Select } from "./shared";
import { birth, type Plan } from "./domain/model";
import { months, shift, format, plus, diff } from "./domain/dates";
import { type Result } from "./domain/calculate";
import { base, versions } from "./domain/rules";
export type Data = { p: Plan; r: Result };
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
    <div className="metrics">
      {items.map(({ label, n, unit, text, icon: Icon }, i) => (
        <Card className={"metric m" + i} key={label}>
          <CardHeader>
            <div className="tile">
              <Icon />
            </div>
            <CardTitle>{label}</CardTitle>
            <button aria-label={"Om " + label} onClick={() => I(i)}>
              <Info />
            </button>
          </CardHeader>
          <CardContent>
            <strong>
              {num(n)} <em>{unit}</em>
            </strong>
            <p className={i === 1 && r.avg >= p.expenses ? "positive" : ""}>
              {text}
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
    <section className="panel graph">
      <div className="heading">
        <h2>
          {scope
            ? p.parents[scope - 1].name + " · netto"
            : "Hushållets ekonomi"}
        </h2>
        {go && (
          <Button variant="ghost" size="sm" onClick={go}>
            Visa ekonomi
            <ArrowRight data-icon="inline-end" />
          </Button>
        )}
      </div>
      {select && (
        <div className="chartscope">
          <Segments
            options={["Hushåll", ...p.parents.map((a) => a.name)]}
            value={scope}
            set={U}
            label="Visa inkomst för"
          />
        </div>
      )}
      <div className="chartkey">
        <span className="net">
          <i />
          {people.length ? "Netto totalt" : "Nettoinkomst"}
        </span>
        {people.map(({ name, i }, n) => (
          <span
            className="person"
            key={i}
            style={{ "--swatch": personColor(n) } as CSSProperties}
          >
            <i />
            {name}
          </span>
        ))}
        {!scope && (
          <span className="expense">
            <i />
            Utgifter
          </span>
        )}
      </div>
      <div className="canvas" onMouseLeave={() => A(-1)}>
        <svg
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
              <text x="0" y={y(n * step) + 4}>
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
                <text x={x(i)} y="191" textAnchor="middle">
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
            className="hint"
            style={{ left: Math.min(74, (active / rows.length) * 90) + "%" }}
          >
            {format(rows[active].m, { month: "short", year: "numeric" })} ·{" "}
            {kr(rows[active].net)}
            {people.map(({ name, i }, n) => (
              <span className="person" key={i}>
                <i style={{ background: personColor(n) }} />
                {name} · {kr(rows[active].persons[i].net)}
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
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
    <section className="panel split">
      <div className="heading">
        <h2>Fördelning av dagar</h2>
        <Button variant="ghost" size="sm" onClick={open}>
          Detaljer
          <ArrowRight data-icon="inline-end" />
        </Button>
      </div>
      <div className="splitbody">
        <div
          className="donut"
          style={{
            background: sum
              ? `conic-gradient(${gradient.join(",")})`
              : "var(--border)",
          }}
        >
          <div>
            <strong>{num(sum)}</strong>använda dagar
          </div>
        </div>
        <div className="breakdown">
          {p.parents.map((a, i) => (
            <div key={i}>
              <strong>
                <i style={{ background: color(i) }} />
                {a.name}
              </strong>
              <b>{percent[i]} %</b>
              <p>{num(used[i])} dagar</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
export function Balances({ p, r }: Data) {
  return (
    <>
      <div className="scrolltable">
        <table>
          <thead>
            <tr>
              <th>Dagstyp</th>
              {p.parents.map((a, i) => (
                <th key={i}>{a.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[
              "Sjukpenningnivå",
              "Lägstanivå",
              "Betald semester",
              "Ledig tid i planen",
            ].map((s, j) => (
              <tr key={s}>
                <th>{s}</th>
                {p.parents.map((a, i) => (
                  <td key={i}>
                    {j === 3
                      ? num(r.leave[i]) + " dagar"
                      : num([r.high, r.low, r.vac][j][i]) +
                        " / " +
                        num(
                          [r.highQuota[i], r.lowQuota[i], a.vacation + a.saved][
                            j
                          ] - [r.high, r.low, r.vac][j][i],
                        )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Använt / kvar inklusive tidigare uttag och överföringar. Ledig tid visas
        i hela dagars motsvarighet, inklusive semester. Efter fyraårsdagen
        gäller det gemensamma taket före individuella saldon.
      </p>
      <p>
        {num(r.left)} föräldrapenningdagar kvar tillsammans · {num(10 - r.ten)}{" "}
        av 10 dagar vid födseln kvar · {num(r.doubles)} dubbeldagar använda.
      </p>
    </>
  );
}
export function Review({ p, r }: Data) {
  const dob = birth(p);
  return (
    <div className="duo review" id="granskning">
      <section className="panel">
        <h2>Kontroll av planen</h2>
        {["Ogiltig", "Risk", "Tips"]
          .flatMap((s) => r.warnings.filter((w) => w.severity === s))
          .map(({ severity, d, title, action, source }) => (
            <details key={title}>
              <summary>
                {severity === "Tips" ? (
                  <Lightbulb />
                ) : severity === "Risk" ? (
                  <TriangleAlert />
                ) : (
                  <OctagonAlert />
                )}
                <Badge
                  variant={severity === "Ogiltig" ? "destructive" : "secondary"}
                >
                  {severity}
                </Badge>
                {title}
                <ChevronRight />
              </summary>
              <p>
                {format(d)} · {action} <SourceLink name={source} />
              </p>
            </details>
          ))}
        {!r.warnings.length && (
          <p>Inga problem hittades i de kontroller som ingår.</p>
        )}
      </section>
      <section className="panel dates">
        <h2>Viktiga datum</h2>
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
            <div key={s + d}>
              <span>{s}</span>
              <b>{format(d)}</b>
            </div>
          ))}
      </section>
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
      <div className="duo">
        <Chart p={p} r={r} select={I} />
        <section className="panel dates">
          <h2>Hela perioden</h2>
          {Object.entries({
            "Netto totalt": r.total,
            "Inkomstbortfall netto": r.loss,
            "Utgifter totalt": p.expenses * r.series.length,
            "Förändring av sparande": r.saved - p.savings,
            "Sparande vid slut": r.saved,
          }).map(([k, v]) => (
            <div key={k}>
              {k}
              <b>{kr(v)}</b>
            </div>
          ))}
        </section>
      </div>
      <section className="panel finance">
        <div className="heading">
          <h2>Månadskalkyl</h2>
          <Select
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
        </div>
        <div className="scrolltable">
          <table>
            <thead>
              <tr>
                <th>Uppskattning</th>
                {p.parents.map((a, j) => (
                  <th key={j}>
                    {a.name}
                    {!a.household && " *"}
                  </th>
                ))}
                <th>Hushåll</th>
              </tr>
            </thead>
            <tbody>
              {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
                <tr key={k}>
                  <th>{labels[k]}</th>
                  {[
                    ...persons.map((a) => a[k]),
                    persons.reduce(
                      (s, a, j) => (p.parents[j].household ? s + a[k] : s),
                      0,
                    ),
                  ].map((v, j) => (
                    <td key={j}>
                      {kr(["withheld", "deduction"].includes(k) ? -v : v)}
                    </td>
                  ))}
                </tr>
              ))}
              {Object.entries({
                Utgifter: -p.expenses,
                "Månadens resultat": row.delta,
                "Ackumulerat sparande": row.saved,
                "Bortfall mot ordinarie arbete": row.loss,
              }).map(([k, v]) => (
                <tr key={k}>
                  <th
                    colSpan={k.startsWith("Bortfall") ? 1 : persons.length + 1}
                  >
                    {k}
                  </th>
                  {k.startsWith("Bortfall") &&
                    persons.map((a, j) => (
                      <td key={j}>{kr(a.normal + a.child - a.net)}</td>
                    ))}
                  <td>{kr(v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {p.parents.some((a) => !a.household) && (
          <p>* Visas separat och ingår inte i hushållets totalsumma.</p>
        )}
        <details>
          <summary>Så räknar vi</summary>
          <p>
            Beloppen är uppskattningar före avstämning med arbetsgivare och
            myndighet. Planen räknar hela budgetmånader, även vid delvis
            planerad månad. Bidrag fördelas på vårdnadshavarna från månaden
            efter födseln.
          </p>
          <p>
            En hel sjukpenningdag beräknas som 0,8 × 0,97 × SGI / 365 med ett
            SGI-tak på {kr(10 * base(p, row.m))}. Grundnivån är 250 kr,
            lägstanivån 180 kr. För 10-dagar används 7,5 prisbasbelopp och
            angivna årsarbetsdagar.
          </p>
          <p>
            Löneavdrag följer andelen kalenderdagar eller schematimmar. Semester
            och 10-dagar följer alltid schemat. Semester återför avdraget med
            ett tillägg. Föräldralön följer angivet avtal per ersatt dag, med
            årsbelopp delat med 365.
          </p>
          {p.parents.map((a, j) => (
            <p key={j}>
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
      </section>
    </>
  );
}
