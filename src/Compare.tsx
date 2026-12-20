import { useState, useRef, useEffect } from "react";
import { Sparkles, Check, LockKeyhole } from "lucide-react";
import { Button } from "./components/ui/button";
import { Badge } from "./components/ui/badge";
import { FieldGroup, FieldLegend, FieldSet } from "./components/ui/field";
import { Panel } from "./components/panel";
import { TableHeader } from "./components/ui/table";
import {
  FiguresTable,
  FiguresBody,
  FiguresRow,
  FiguresColumn,
  FiguresLabel,
  FiguresCell,
} from "./components/figures-table";
import { Tick, Num, kr, num } from "./shared";
import { type Plan } from "./domain/model";
import { calculate, type Result } from "./domain/calculate";
import { alternatives, defaults, goals } from "./domain/optimize";
import type { Data } from "./Overview";
import { format } from "./domain/dates";
import { GlossaryText } from "./GlossaryText";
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
      <p className="my-2 text-caption">
        <b>{best.plan.name}</b> får högst poäng bland de prövade alternativen
        med{" "}
        <GlossaryText>
          {selected.map((i) => details[i]).join(", ")}
        </GlossaryText>
        .
      </p>
      {!vs && best.plan.name === "Nuvarande plan" ? (
        <p className="my-2 text-caption">
          Inga ytterligare förslag klarade villkoren.
        </p>
      ) : (
        <p className="my-2 text-caption">
          Jämfört med {vs?.plan.name ?? "nuvarande plan"} ger det{" "}
          {delta(r.total - other.total, "kr")} i{" "}
          <GlossaryText>netto</GlossaryText>. Gemensamma lediga dagar blir{" "}
          {days(r.together - other.together)} och sparade dagar blir{" "}
          {days(r.left - other.left)}.
        </p>
      )}
      <p className="my-2 text-caption">
        <GlossaryText>
          Kontrollera uttagsnivåer och datum genom att spara ett förslag som
          nytt scenario. Ett förslag kan kräva att ni för över dagar mellan er.
        </GlossaryText>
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
      <>
        <FiguresTable>
          <TableHeader>
            <FiguresRow>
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
                <FiguresColumn key={s}>
                  <GlossaryText>{s}</GlossaryText>
                </FiguresColumn>
              ))}
            </FiguresRow>
          </TableHeader>
          <FiguresBody>
            {rows.map(({ plan, r: v }, i) => (
              <FiguresRow key={i}>
                <FiguresLabel>
                  {plan.name}{" "}
                  {v.invalid && <Badge variant="destructive">Ogiltig</Badge>}
                  {generated && i === 0 && <Badge>Rekommenderad</Badge>}
                </FiguresLabel>
                <FiguresCell>{kr(v.total)}</FiguresCell>
                <FiguresCell>{kr(v.avg)}</FiguresCell>
                <FiguresCell>{v.continuous} d</FiguresCell>
                <FiguresCell>{v.together} d</FiguresCell>
                <FiguresCell>
                  {v.leave.map((n, j) => (
                    <div key={j}>
                      {plan.parents[j].name} · {num(n)}
                    </div>
                  ))}
                </FiguresCell>
                <FiguresCell>{kr(v.supplement)}</FiguresCell>
                <FiguresCell>{num(v.left)}</FiguresCell>
                <FiguresCell>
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
                </FiguresCell>
              </FiguresRow>
            ))}
          </FiguresBody>
        </FiguresTable>
        <p className="my-2 text-caption">
          <GlossaryText>
            ¹ Sammanhängande kalenderdagar. ² Ledighet i hela dagar per person,
            inklusive semester. Beloppen är uppskattningar för {format(p.start)}{" "}
            – {format(p.until)}.
          </GlossaryText>
        </p>
      </>
    );
  }
  return (
    <>
      <Panel>
        <h2 className="mb-4">Optimera plan</h2>
        <p className="mb-5 text-caption">
          <GlossaryText>
            Välj ett eller flera mål med lika vikt. Vi provar olika byten,
            uttagstakter och gemensamma perioder fram till förskolestart.
            Planens slutdatum är gränsen för jämförelsen.{" "}
            {p.parents.length > p.guardians &&
              "För fler deltagare provar vi också turer i slutet av perioden utifrån överförda dagar. Lås egna perioder för andra upplägg."}
          </GlossaryText>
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
            <FieldGroup className="grid grid-cols-3 gap-4 max-lg:grid-cols-2 max-sm:grid-cols-1">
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
            <FieldGroup className="my-5.5 flex-row flex-wrap items-end gap-4 *:w-55 max-sm:*:w-full">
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
          <p className="my-2 text-caption">
            <LockKeyhole className="inline size-4 text-primary" />{" "}
            {p.blocks.filter((b) => b.locked).length} låsta perioder ·{" "}
            <GlossaryText>Netto</GlossaryText>
            minst {kr(p.min)}/mån · Sparande minst 0 kr. Lås perioder på
            tidslinjen och ändra inkomstgränsen i Grunduppgifter.
          </p>
          <Button
            className="mt-3.5"
            disabled={busy || !c.goals.length}
            type="submit"
          >
            <Sparkles data-icon="inline-start" />
            {busy ? "Beräknar…" : "Generera planer"}
          </Button>
        </form>
        {results && (
          <div aria-live="polite">
            <h3 className="mt-3.5">
              {results.length ? "Förslag" : "Inga planer matchade"}
            </h3>
            {results.length ? (
              <>
                {explanation(results, r, c.goals)}
                {compare(results, true)}
                <p className="my-2 text-caption">
                  Varje mål poängsätts mellan lägsta och högsta resultat. Balans
                  tar medelvärdet av alla sex. Vi visar högst sex förslag som
                  klarar modellens hårda kontroller. Ett bättre upplägg kan
                  finnas. Kontrollera varningar när du sparat förslaget.
                </p>
              </>
            ) : (
              <p className="my-2 text-caption">
                <GlossaryText>
                  Kontrollera låsta perioder, tidsintervallet och tidigare
                  uttag. Prova att sänka gränserna eller se över
                  förskolestarten.
                </GlossaryText>
              </p>
            )}
          </div>
        )}
      </Panel>
      <Panel>
        <h2 className="mb-4">Sparade scenarier</h2>
        {compare(
          matched.map((plan) => ({ plan, r: calculate(plan) })),
          false,
        )}
        {matched.length < all.length && (
          <p className="my-2 text-caption">
            {all.length - matched.length} scenarier har en annan planperiod och
            visas inte i jämförelsen.
          </p>
        )}
      </Panel>
    </>
  );
}
