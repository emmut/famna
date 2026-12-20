import { Family } from "./Family";
import { useState } from "react";
import { LockKeyhole, Trash2 } from "lucide-react";
import {
  FormGrid,
  FormSection,
  FormNote,
  FormActions,
} from "./components/form-grid";
import { Button } from "./components/ui/button";
import { Alert, AlertDescription } from "./components/ui/alert";
import { Modal, Text, Num, Tick, Select, Segments, kr } from "./shared";
import { calculate, municipalities, taxRate } from "./domain/calculate";
import {
  birth,
  quotas,
  insert,
  kinds,
  type Plan,
  type Parent,
  type Block,
} from "./domain/model";
import { diff } from "./domain/dates";
import { GlossaryText } from "./GlossaryText";
type Props = { p: Plan; save: (p: Plan) => void; close: () => void };
export function Settings({
  p,
  save,
  close,
  startTab,
}: Props & { startTab: number }) {
  const [draft, set] = useState(() => structuredClone(p)),
    [tab, T] = useState(startTab);
  const edit = (patch: Partial<Plan>) => set({ ...draft, ...patch });
  const i = tab - 1,
    a = draft.parents[i];
  const change = (patch: Partial<Parent>) =>
    edit({
      parents: draft.parents.map((b, j) => (i === j ? { ...b, ...patch } : b)),
    });
  const n = (
    k: keyof Plan,
    label: string,
    min = 0,
    max?: number,
    step?: number,
  ) => (
    <Num
      key={k}
      label={label}
      v={draft[k] as number}
      set={(v) => edit({ [k]: v })}
      min={min}
      max={max}
      step={step}
    />
  );
  const x = (k: keyof Parent, label: string, min = 0, max?: number) => (
    <Num
      key={k}
      label={label}
      v={a[k] as number}
      set={(v) => change({ [k]: v })}
      min={min}
      max={max}
    />
  );
  const d = (k: keyof Plan, label: string, required = true) => (
    <Text
      label={label}
      type="date"
      v={draft[k] as string}
      set={(v) => edit({ [k]: v })}
      min="2012-01-01"
      max="2050-12-31"
      required={required}
    />
  );
  const error = validate(draft);
  const tabs = [
    "Familj",
    ...draft.parents.map((a, i) => a.name || "Person " + (i + 1)),
    "Dagar",
  ];
  const { highQuota, lowQuota } = quotas(draft);
  const [reset, R] = useState(false);
  return (
    <Modal
      title="Grunduppgifter"
      desc="Välj ett namn för lön och arbetstid. Under Dagar kan du fördela föräldrapenning. Allt sparas i den här webbläsaren."
      close={close}
    >
      {tabs.length > 4 || tabs.some((t) => t.length > 10) ? (
        <Select
          label="Uppgifter för"
          v={String(tab)}
          set={(v) => T(+v)}
          options={Object.fromEntries(tabs.map((t, i) => [i, t]))}
        />
      ) : (
        <Segments
          scrollable
          options={tabs}
          label="Uppgifter för"
          value={tab}
          set={T}
        />
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!error)
            save({
              ...draft,
              example: false,
              parents: draft.parents.map((a) => ({
                ...a,
                name: a.name.trim(),
              })),
              name:
                draft.example && draft.name === "Exempelplan"
                  ? "Grundplan"
                  : draft.name,
              blocks: reset ? [] : draft.blocks,
              done: reset ? [] : draft.done,
            });
        }}
      >
        <FormGrid key={tab}>
          {tab === 0 ? (
            <>
              <h3 className="col-span-full">Vilka är med i planen?</h3>
              <Family p={draft} set={set} />
              {d("due", "Beräknad födsel")}
              {d("born", "Faktisk födsel", false)}
              {d("home", "Hem från BB", false)}
              {d("school", "Önskad förskolestart")}
              {d("start", "Planens första dag")}
              {d("until", "Planens sista dag")}
              <FormNote className="col-span-full">
                Faktisk födsel ersätter beräknat datum. Perioderna ligger kvar
                på sina datum. Utanför dem räknar vi med arbete.
              </FormNote>
              <Tick label="Börja med tom tidslinje" v={reset} set={R} />
              <Tick
                label="Behöver bekräfta föräldraskap"
                v={draft.confirm}
                set={(v) => edit({ confirm: v })}
              />
              <h3 className="col-span-full">
                <GlossaryText>Hushållets ekonomi</GlossaryText>
              </h3>
              {n("expenses", "Utgifter (kr/mån)")}
              {n("min", "Lägsta netto (kr/mån)")}
              {n("savings", "Sparande (kr)")}
              {n("extra", "Övriga barn med barnbidrag", 0, 20, 1)}
              <FormSection title="Bidrag, prognos och tidsfrister">
                <FormGrid>
                  {n("childAmount", "Bidrag per barn (kr/mån)")}
                  {n("extraAmount", "Flerbarnstillägg (−1 = auto)", -1)}
                  {d("gradeEnd", "Sista dag i årskurs fem", false)}
                  {n("forecast", "Prisbasbelopp från 2028", 1)}
                  {n("queue", "Förskolekö (månader)", 0, 36, 1)}
                  {n("notice", "Anmälan till jobbet (månader)", 0, 12, 1)}
                </FormGrid>
              </FormSection>
            </>
          ) : tab === draft.parents.length + 1 ? (
            <>
              <FormNote className="col-span-full">
                Barnets 390 dagar på sjukpenningnivå och 90 på lägstanivå
                tilldelas{" "}
                {draft.guardians === 1
                  ? "vårdnadshavaren"
                  : "vårdnadshavarna med hälften var"}
                . Ange uttag före planens start, inklusive dubbeldagar i
                respektive nivå.
              </FormNote>
              {draft.parents.map((parent, j) => (
                <div key={j} className="col-span-full">
                  <h3>{parent.name}</h3>
                  <FormNote>
                    Tilldelat efter överföring · {highQuota[j]} sjukpenningdagar
                    och {lowQuota[j]} på lägstanivå
                  </FormNote>
                  <FormGrid>
                    {(["usedHigh", "usedLow", "priorAbsence"] as const).map(
                      (k, l) => (
                        <Num
                          key={k}
                          label={
                            [
                              "Sjukpenningnivå",
                              "Lägstanivå",
                              "Semestergrundande frånvaro",
                            ][l]
                          }
                          min={0}
                          step={0.125}
                          v={parent[k]}
                          set={(v) =>
                            edit({
                              parents: draft.parents.map((b, t) =>
                                t === j ? { ...b, [k]: v } : b,
                              ),
                            })
                          }
                        />
                      ),
                    )}
                  </FormGrid>
                </div>
              ))}
              {n("priorDouble", "Tidigare dubbeldagar", 0, 60, 0.125)}
              {n("priorBirth", "Använda 10-dagar", 0, 10, 0.125)}
              {draft.parents.length > 1 && (
                <>
                  <h3 className="col-span-full">
                    <GlossaryText>Överför dagar</GlossaryText>
                  </h3>
                  <FormNote className="col-span-full">
                    Varje vårdnadshavare har 90 reserverade sjukpenningdagar.
                    Till andra närstående kan varje vårdnadshavare överlåta
                    totalt {90 / draft.guardians} dagar. Gör överföringen på
                    Mina sidor.
                  </FormNote>
                  {draft.guardians === 2 && (
                    <>
                      <FormNote className="col-span-full">
                        Positivt antal överförs till {draft.parents[0].name},
                        negativt till {draft.parents[1].name}.
                      </FormNote>
                      {n("transfer", "Sjukpenningnivå", -105, 105, 0.125)}
                      {n("lowTransfer", "Lägstanivå", -45, 45, 0.125)}
                    </>
                  )}
                  {draft.parents.map(
                    (a, j) =>
                      j >= draft.guardians &&
                      draft.parents
                        .slice(0, draft.guardians)
                        .map((donor, k) => (
                          <div key={j + "-" + k} className="col-span-full">
                            <h3>
                              Från {donor.name} till {a.name}
                            </h3>
                            <FormGrid>
                              {(["high", "low"] as const).map((level) => (
                                <Num
                                  key={level}
                                  label={
                                    level === "high"
                                      ? "Sjukpenningnivå"
                                      : "Lägstanivå"
                                  }
                                  v={a.grants[k][level]}
                                  step={0.125}
                                  set={(v) =>
                                    edit({
                                      parents: draft.parents.map((parent, n) =>
                                        n === j
                                          ? {
                                              ...parent,
                                              grants: parent.grants.map(
                                                (g, t) =>
                                                  t === k
                                                    ? { ...g, [level]: v }
                                                    : g,
                                              ),
                                            }
                                          : parent,
                                      ),
                                    })
                                  }
                                />
                              ))}
                            </FormGrid>
                          </div>
                        )),
                  )}
                </>
              )}
            </>
          ) : (
            <>
              <Text
                label="Förnamn"
                v={a.name}
                required
                set={(v) => change({ name: v })}
              />
              {x("salary", "Heltidslön (kr/mån)")}
              {x("work", "Ordinarie tjänst (%)", 1, 100)}
              {x("sgi", "SGI (kr/år)")}
              <Select
                label="Kommun"
                options={Object.fromEntries(municipalities.map((m) => [m, m]))}
                v={a.city}
                set={(city) => change({ city })}
              />
              {x("taxAdjust", "Skattejustering (%-enheter)", -20, 50)}
              <FormNote className="col-span-full">
                SGI är sjukpenninggrundande årsinkomst. Ange den separat från
                lönen. Kommun och region tar ut {taxRate(a, draft.start)} %
                enligt SCB. Nettot beräknas med en justerbar schablon.
              </FormNote>
              <FormSection title="Skatt och kvalificering">
                <FormNote>
                  Ange hur många procentenheter som ska dras från den justerade
                  kommunalskatten. Välj noll för att använda hela skattesatsen.
                  Schablonen ersätter inte Skatteverkets skattetabell.
                </FormNote>
                <FormGrid>
                  {x("wageRelief", "Reduktion på lön", 0, 50)}
                  {x("fpRelief", "Reduktion på ersättning", 0, 50)}
                </FormGrid>
                <FormNote>
                  För att få inkomstbaserat belopp under barnets första 180
                  uttagsdagar behöver du normalt ha haft rätt till sjukpenning
                  över lägstanivån i 240 dagar i följd före beräknad födsel.
                  Kontrollera med Försäkringskassan om du är osäker.
                </FormNote>
              </FormSection>
              <Tick
                label="Uppfyller 240-dagarsvillkoret"
                v={a.qualifies}
                set={(qualifies) => change({ qualifies })}
              />
              <FormSection title="Arbetsschema och skiftgång">
                <FormNote>
                  Ange timmar per dag i en återkommande cykel från startdatum. 0
                  betyder ledig. Tjänstgöringsgraden styr lönen.
                </FormNote>
                <FormGrid>
                  <Text
                    label="Cykelns första dag"
                    type="date"
                    required
                    v={a.anchor}
                    set={(anchor) => change({ anchor })}
                  />
                  <Select
                    label="Cykellängd"
                    options={Object.fromEntries(
                      Array.from({ length: 42 }, (_, i) => [
                        i + 1,
                        i + 1 + " dagar",
                      ]),
                    )}
                    v={String(a.hours.length)}
                    set={(v) =>
                      change({
                        hours: Array.from(
                          { length: +v },
                          (_, i) => a.hours[i % a.hours.length],
                        ),
                      })
                    }
                  />
                  {a.hours.map((h, j) => (
                    <Num
                      key={j}
                      label={"Dag " + (j + 1)}
                      v={h}
                      min={0}
                      max={24}
                      set={(v) =>
                        change({
                          hours: a.hours.map((z, k) => (j === k ? v : z)),
                        })
                      }
                    />
                  ))}
                  <Tick
                    label="Arbetar även röda dagar"
                    v={a.red}
                    set={(red) => change({ red })}
                  />
                  {x("yearDays", "Årsarbetstid (dagar)", 1, 366)}
                </FormGrid>
              </FormSection>
              <h3 className="col-span-full">
                <GlossaryText>Avtal och semester</GlossaryText>
              </h3>
              <Text
                label="Kollektivavtal"
                v={a.agreement}
                set={(agreement) => change({ agreement })}
              />
              <Select
                label="Löneavdrag"
                glossaryOptions
                options={{
                  calendar: "Kalenderdagar",
                  hours: "Schemalagda timmar",
                }}
                v={a.deduction}
                set={(deduction) => change({ deduction })}
              />
              {x("vacation", "Betalda dagar i planen")}
              {x("saved", "Sparade semesterdagar")}
              {x("bonus", "Semestertillägg (% per dag)")}
              <Tick
                label="Kvalificerad för föräldralön"
                v={a.eligible}
                set={(eligible) => change({ eligible })}
              />
              {a.eligible && (
                <>
                  <Select
                    label="Modell för föräldralön"
                    v={a.model}
                    set={(model) => change({ model })}
                    options={{
                      percent: "Andel av lön",
                      fixed: "Fast dagbelopp",
                    }}
                  />
                  {x("maxDays", "Antal ersättningsdagar")}
                  {x(
                    "supplement",
                    a.model === "percent"
                      ? "Under taket (%)"
                      : "Kronor per dag",
                  )}
                  {a.model === "percent" && x("top", "Över taket (%)")}
                </>
              )}
              <FormNote className="col-span-full">
                Avtalets namn används som anteckning. Ange de faktiska villkoren
                ovan. Föräldralön beräknas per uttagen sjukpenningdag.
              </FormNote>
            </>
          )}
        </FormGrid>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>
              <GlossaryText>{error}</GlossaryText>
            </AlertDescription>
          </Alert>
        )}
        <FormActions>
          <Button type="button" variant="outline" onClick={close}>
            Avbryt
          </Button>
          <Button disabled={!!error} type="submit">
            Spara uppgifter
          </Button>
        </FormActions>
      </form>
    </Modal>
  );
}
function validate(p: Plan) {
  if (!p.parents.some((a) => a.household))
    return "Välj minst en person för hushållets ekonomi under Familj.";
  if (
    p.parents.some((a) =>
      Object.entries(a).some(
        ([k, v]) =>
          typeof v === "number" &&
          (!Number.isFinite(v) || (k !== "taxAdjust" && v < 0)),
      ),
    ) ||
    [
      p.expenses,
      p.min,
      p.savings,
      p.extra,
      p.forecast,
      p.notice,
      p.queue,
      p.childAmount,
    ].some((n) => n < 0) ||
    p.forecast === 0
  )
    return "Kontrollera att alla belopp och antal är giltiga.";
  if (
    !p.start ||
    !p.until ||
    !p.due ||
    !p.school ||
    p.until < p.start ||
    diff(p.start, p.until) > 4750 ||
    p.start < "2024-01-01"
  )
    return "Ange en giltig planperiod från 2024 på högst 13 år och fyll i familjens datum.";
  if (p.school <= birth(p) || (p.home && p.home < birth(p)))
    return "Kontrollera födelsedatum, hemkomst och förskolestart.";
  if (
    p.parents.some(
      (a) =>
        !a.name.trim() ||
        !a.hours.some((h) => h > 0) ||
        !a.anchor ||
        a.yearDays <= 0 ||
        a.hours.some((h) => h < 0 || h > 24) ||
        a.work <= 0 ||
        a.work > 100,
    )
  )
    return "Kontrollera namn, tjänstgöringsgrad och schema för alla personer.";
}
export function Editor({
  p,
  save,
  close,
  original,
  b,
}: { original?: Block; b: Block } & Props) {
  const [v, set] = useState(b);
  const pair =
    b.kind === "double"
      ? p.blocks.find(
          (t) =>
            t.who !== b.who &&
            t.kind === "double" &&
            t.from <= b.from &&
            t.to >= b.to,
        )
      : undefined;
  const [partner, pick] = useState(pair?.who ?? (b.who === 0 ? 1 : 0));
  const options = Object.fromEntries(
    Object.entries(kinds).filter(
      ([k]) =>
        p.parents.length > 1 ||
        (k !== "double" && (k !== "birth" || p.birthing !== 0)),
    ),
  );
  const edit = (patch: Partial<Block>) => {
    if (patch.who === partner) pick(v.who);
    set({ ...v, ...patch });
  };
  const valid = v.from >= p.start && v.to <= p.until && v.from <= v.to;
  const rest = p.blocks.filter((t) => t !== original);
  const next = {
    ...p,
    blocks:
      v.kind === "double"
        ? insert(insert(rest, v), { ...v, who: partner })
        : insert(rest, v),
  };
  const r = valid ? calculate(next) : undefined;
  const paid =
    !["vacation", "birth", "free"].includes(v.kind) &&
    (v.kind !== "work" || v.part < 1);
  const warning = r?.warnings.find((w) => w.severity === "Ogiltig");
  return (
    <Modal
      title={original ? "Ändra period" : "Lägg till period"}
      desc="Perioden ersätter tidigare planering på dessa datum. Övrig tid räknas som ordinarie arbete."
      close={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) save(next);
        }}
      >
        <FormGrid>
          <Select
            label="Person"
            options={Object.fromEntries(p.parents.map((a, i) => [i, a.name]))}
            v={String(v.who)}
            set={(who) => {
              edit({ who: +who });
            }}
          />
          <Select
            label="Aktivitet"
            glossaryOptions
            v={v.kind}
            options={options}
            set={(kind) =>
              edit({
                kind: kind as Block["kind"],
                part: 1,
                who:
                  kind === "birth" && v.who === p.birthing
                    ? v.who === 0
                      ? 1
                      : 0
                    : v.who,
                level: ["work", "birth", "vacation", "free"].includes(kind)
                  ? "none"
                  : "high",
                days: kind === "birth" ? "schedule" : "week",
              })
            }
          />
          {v.kind === "double" && (
            <Select
              label="Dubbeldagar med"
              options={Object.fromEntries(
                p.parents.flatMap((a, i) => (i === v.who ? [] : [[i, a.name]])),
              )}
              v={String(partner)}
              set={(v) => pick(+v)}
            />
          )}
          <Text
            type="date"
            label="Från och med"
            required
            v={v.from}
            min={p.start}
            max={p.until}
            set={(from) => edit({ from })}
          />
          <Text
            type="date"
            label="Till och med"
            required
            v={v.to}
            min={p.start}
            max={p.until}
            set={(to) => edit({ to })}
          />
          {v.kind !== "vacation" && (
            <Select
              label={
                v.kind === "work"
                  ? "Arbete av ordinarie tid"
                  : "Ledighet av ordinarie tid"
              }
              options={Object.fromEntries(
                [1, 0.75, 0.5, 0.25, v.kind === "work" ? 0.875 : 0.125].map(
                  (f) => [String(f), f * 100 + " %"],
                ),
              )}
              v={String(v.part)}
              set={(part) =>
                edit({
                  part: +part,
                  ...(v.kind === "work" && +part === 1
                    ? { level: "none" }
                    : {}),
                })
              }
            />
          )}
          {paid && (
            <>
              <Select
                label="Ersättning för ledig tid"
                glossaryOptions
                options={{
                  high: "Sjukpenningnivå",
                  low: "Lägstanivå",
                  ...(v.kind !== "double" ? { none: "Utan ersättning" } : {}),
                }}
                v={v.level}
                set={(level) => edit({ level: level as Block["level"] })}
              />
              {v.level !== "none" && (
                <Select
                  label="Uttagsdagar"
                  glossaryOptions
                  v={v.days}
                  options={{
                    schedule: "Schemalagda arbetsdagar",
                    week: "Måndag – fredag",
                    few: "Måndag – onsdag",
                    four: "Måndag – torsdag",
                    all: "Alla dagar",
                  }}
                  set={(days) => edit({ days: days as Block["days"] })}
                />
              )}
            </>
          )}
          <Tick
            label="Lås vid optimering"
            v={v.locked}
            set={(locked) => edit({ locked })}
          />
        </FormGrid>
        {v.kind === "double" && (
          <p>
            De två valda personernas perioder ersätts. Vid borttagning behöver
            du ta bort perioden för var och en.
          </p>
        )}
        {r ? (
          <div className="my-4.5 rounded-lg bg-secondary p-3.5 text-secondary-foreground">
            <GlossaryText>Uppskattat netto</GlossaryText> {kr(r.avg)}/mån ·{" "}
            {r.left} dagar kvar
          </div>
        ) : (
          <p>Kontrollera att datumen ligger inom planen.</p>
        )}
        {warning && (
          <Alert variant="destructive">
            <AlertDescription>
              <GlossaryText>
                {warning.title}. {warning.action}
              </GlossaryText>
            </AlertDescription>
          </Alert>
        )}
        <FormActions>
          {original && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => save({ ...p, blocks: rest })}
            >
              <Trash2 />
              Ta bort
            </Button>
          )}
          <Button type="button" variant="outline" onClick={close}>
            Avbryt
          </Button>
          <Button type="submit" disabled={!valid}>
            {v.locked && <LockKeyhole />}Spara period
          </Button>
        </FormActions>
      </form>
    </Modal>
  );
}
