import { useState, useRef, useEffect } from "react";
import { Sparkles, Check, LockKeyhole } from "lucide-react";
import { Button } from "./components/ui/button";
import { Badge } from "./components/ui/badge";
import { FieldGroup, FieldLegend, FieldSet } from "./components/ui/field";
import { Tick, Num, kr, num } from "./shared";
import { type Plan } from "./domain/model";
import { calculate, type Result } from "./domain/calculate";
import { alternatives, defaults, goals } from "./domain/optimize";
import type { Data } from "./Overview";
import { format } from "./domain/dates";
function explanation(
  rows: ReturnType<typeof alternatives>,
  current: Result,
  selected: number[],
) {
  const best = rows[0],
    r = best.r;
  const vs = best.plan.name === "Nuvarande plan" ? rows[1] : undefined;
  const other = vs?.r ?? current;
  const details = [
    r.continuous + " dagar i följd",
    kr(r.total) + " i netto",
    r.together + " gemensamma dagar",
    r.leave
      .map((n, i) => num(n) + " dagar för " + best.plan.parents[i].name)
      .join(", "),
    kr(r.supplement) + " i föräldralön",
    num(r.left) + " sparade dagar",
    "högst medelpoäng för de sex målen",
  ];
  const delta = (v: number, unit: string) =>
    v === 0
      ? "samma belopp"
      : num(Math.abs(Math.round(v))) +
        " " +
        unit +
        (v < 0 ? " mindre" : v > 0 ? " mer" : " i skillnad");
  const days = (v: number) =>
    v === 0 ? "oförändrade" : num(Math.abs(v)) + (v < 0 ? " färre" : " fler");
  return (
    <>
      <p>
        <b>{best.plan.name}</b> får högst poäng bland de prövade alternativen
        med {selected.map((i) => details[i]).join(", ")}.
      </p>
      {!vs && best.plan.name === "Nuvarande plan" ? (
        <p>Inga ytterligare förslag klarade villkoren.</p>
      ) : (
        <p>
          Jämfört med {vs?.plan.name ?? "nuvarande plan"} ger det{" "}
          {delta(r.total - other.total, "kr")} i netto. Gemensamma lediga dagar
          blir {days(r.together - other.together)} och sparade dagar blir{" "}
          {days(r.left - other.left)}.
        </p>
      )}
      <p>
        Kontrollera uttagsnivåer och datum genom att spara ett förslag som nytt
        scenario. Ett förslag kan kräva att ni för över dagar mellan er.
      </p>
    </>
  );
}
export function Compare({
  p,
  r,
  all,
  choose,
  add,
}: Data & {
  all: Plan[];
  choose: (i: number) => void;
  add: (p: Plan) => void;
}) {
  const [c, C] = useState(defaults),
    [results, R] = useState<ReturnType<typeof alternatives>>(),
    [busy, B] = useState(false);
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  const search = () => {
    B(true);
    R(undefined);
    const w = new Worker(
      new URL("./domain/search.worker.ts", import.meta.url),
      { type: "module" },
    );
    worker.current = w;
    w.onmessage = ({ data }: { data: { plan: Plan; score: number }[] }) => {
      R(data.map((x) => ({ ...x, r: calculate(x.plan) })));
      w.terminate();
      B(false);
    };
    w.onerror = () => {
      w.terminate();
      R(alternatives(p, c));
      B(false);
    };
    w.postMessage({ p, c });
  };

  const matched = all.filter(
    (plan) => p.start === plan.start && p.until === plan.until,
  );
  function compare(rows: { plan: Plan; r: Result }[], generated: boolean) {
    return (
      <div className="scrolltable">
        <table>
          <thead>
            <tr>
              {[
                "Plan",
                "Netto totalt",
                "Netto/mån",
                "Ledighet¹",
                "Tillsammans",
                "Ledig tid²",
                "Föräldralön",
                "Dagar kvar",
                "",
              ].map((s) => (
                <th key={s}>{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ plan, r: v }, i) => (
              <tr key={i}>
                <th>
                  {plan.name}{" "}
                  {v.invalid && <Badge variant="destructive">Ogiltig</Badge>}
                  {generated && i === 0 && <Badge>Rekommenderad</Badge>}
                </th>
                <td>{kr(v.total)}</td>
                <td>{kr(v.avg)}</td>
                <td>{v.continuous} d</td>
                <td>{v.together} d</td>
                <td>
                  {v.leave.map((n, j) => (
                    <div key={j}>
                      {plan.parents[j].name} · {num(n)}
                    </div>
                  ))}
                </td>
                <td>{kr(v.supplement)}</td>
                <td>{num(v.left)}</td>
                <td>
                  {generated ? (
                    <Button size="sm" onClick={() => add(plan)}>
                      Spara som ny
                    </Button>
                  ) : plan === p ? (
                    <Check />
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => choose(all.indexOf(plan))}
                    >
                      Öppna
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          ¹ Sammanhängande kalenderdagar. ² Ledighet i hela dagar per person,
          inklusive semester. Beloppen är uppskattningar för {format(p.start)} –{" "}
          {format(p.until)}.
        </p>
      </div>
    );
  }
  return (
    <>
      <section className="panel optimizer">
        <h2>Optimera plan</h2>
        <p>
          Välj ett eller flera mål med lika vikt. Vi provar olika byten,
          uttagstakter och gemensamma perioder fram till förskolestart. Planens
          slutdatum är gränsen för jämförelsen.{" "}
          {p.parents.length > p.guardians &&
            "För fler deltagare provar vi också turer i slutet av perioden utifrån överförda dagar. Lås egna perioder för andra upplägg."}
        </p>
        <form
          onChange={() => R(undefined)}
          onSubmit={(e) => {
            e.preventDefault();
            search();
          }}
        >
          <FieldSet disabled={busy}>
            <FieldLegend>Mål</FieldLegend>
            <FieldGroup className="goalgrid">
              {goals.map((label, i) =>
                p.parents.length === 1 && [2, 3].includes(i) ? null : (
                  <Tick
                    key={i}
                    label={label}
                    v={c.goals.includes(i)}
                    set={(on) => {
                      R(undefined);
                      C({
                        ...c,
                        goals: on
                          ? [...c.goals, i]
                          : c.goals.filter((n) => n !== i),
                      });
                    }}
                  />
                ),
              )}
            </FieldGroup>
          </FieldSet>
          <fieldset disabled={busy}>
            <FieldGroup className="goallimits">
              {p.parents.length > 1 && (
                <Num
                  label="Minst dagar tillsammans"
                  v={c.together}
                  set={(together) => C({ ...c, together })}
                />
              )}
              <Num
                label="Minst sparade dagar"
                v={c.reserve}
                set={(reserve) => C({ ...c, reserve })}
              />
              <Tick
                label="Undvik SGI-risk"
                v={c.protect}
                set={(protect) => {
                  R(undefined);
                  C({ ...c, protect });
                }}
              />
            </FieldGroup>
          </fieldset>
          <p>
            <LockKeyhole /> {p.blocks.filter((b) => b.locked).length} låsta
            perioder · Netto minst {kr(p.min)}/mån · Sparande minst 0 kr. Lås
            perioder på tidslinjen och ändra inkomstgränsen i Grunduppgifter.
          </p>
          <Button disabled={busy || !c.goals.length} type="submit">
            <Sparkles data-icon="inline-start" />
            {busy ? "Beräknar…" : "Generera planer"}
          </Button>
        </form>
        {results && (
          <div aria-live="polite">
            <h3>{results.length ? "Förslag" : "Inga planer matchade"}</h3>
            {results.length ? (
              <>
                {explanation(results, r, c.goals)}
                {compare(results, true)}
                <p>
                  Varje mål poängsätts mellan lägsta och högsta resultat. Balans
                  tar medelvärdet av alla sex. Vi visar högst sex förslag som
                  klarar modellens hårda kontroller. Ett bättre upplägg kan
                  finnas. Kontrollera varningar när du sparat förslaget.
                </p>
              </>
            ) : (
              <p>
                Kontrollera låsta perioder, tidsintervallet och tidigare uttag.
                Prova att sänka gränserna eller se över förskolestarten.
              </p>
            )}
          </div>
        )}
      </section>
      <section className="panel">
        <h2>Sparade scenarier</h2>
        {compare(
          matched.map((plan) => ({ plan, r: calculate(plan) })),
          false,
        )}
        {matched.length < all.length && (
          <p>
            {all.length - matched.length} scenarier har en annan planperiod och
            visas inte i jämförelsen.
          </p>
        )}
      </section>
    </>
  );
}
