import { useEffect, useMemo, useState } from "react";
import {
  CalendarRange,
  ChartNoAxesCombined,
  Columns2,
  ListChecks,
  SlidersHorizontal,
  CircleHelp,
  Download,
  Sparkles,
  ChevronDown,
  Copy,
  Layers,
  Check,
  Trash2,
  FileSpreadsheet,
  FileJson,
  Printer,
  ShieldCheck,
  ArrowRight,
  TriangleAlert,
  Plus,
} from "lucide-react";
import { Button } from "./components/ui/button";
import { Alert, AlertDescription } from "./components/ui/alert";
import { FieldGroup } from "./components/ui/field";
import { cn } from "cn";
import { Panel } from "./components/panel";
import { Modal, Text, Tick, SourceLink, kr } from "./shared";
import {
  initial,
  upgrade,
  kinds,
  timeline,
  type Plan,
  type Block,
} from "./domain/model";
import { calculate, checklist } from "./domain/calculate";
import { format } from "./domain/dates";
import { sources, versions, type Source } from "./domain/rules";
import { ThemeMenu } from "./ThemeMenu";
import { Timeline } from "./Timeline";
import { NewPlan, Welcome } from "./Onboarding";
import { Settings, Editor } from "./Forms";
import { Metrics, Chart, Split, Review, Finance, Balances } from "./Overview";
import { Compare } from "./Compare";
import { Glossary } from "./Glossary";
import { GlossaryText } from "./GlossaryText";
const nav = ["Planering", "Ekonomi", "Jämför planer", "Checklista"],
  icons = [CalendarRange, ChartNoAxesCombined, Columns2, ListChecks];
const key = "famna.plans.v1";
function restore(): { plans: Plan[]; current: number } {
  try {
    const state = JSON.parse(localStorage.getItem(key) || "null");
    if (state?.plans?.[state.current])
      return {
        plans: (state.plans as Plan[]).map(upgrade),
        current: Number(state.current),
      };
  } catch {}
  return { plans: [], current: 0 };
}
const wordmarkClass =
  "flex items-center gap-2 font-display text-3xl font-extrabold tracking-tighter max-lg:text-2xl max-sm:gap-1";

function Wordmark() {
  return (
    <>
      <svg
        width="38"
        height="38"
        viewBox="0 0 42 42"
        fill="none"
        aria-hidden="true"
        className="text-primary max-sm:w-7.5"
      >
        <path
          d="M21 36C18 33 4 25 4 15C4 6 16 3 21 13C26 3 38 6 38 15C38 25 24 33 21 36Z"
          stroke="currentColor"
          strokeWidth="4.3"
          strokeLinejoin="round"
        />
        <circle cx="21" cy="21" r="4" fill="currentColor" />
        <path d="M14 30Q21 23 28 30L21 36Z" fill="currentColor" />
      </svg>
      Famna
    </>
  );
}

export function App() {
  const [state, set] = useState(restore),
    { plans, current } = state,
    p = plans.at(current),
    r = useMemo(() => p && calculate(p), [p]);
  const [page, P] = useState(0),
    [settingsTab, setTab] = useState(0),
    [modal, M] = useState(""),
    [edit, E] = useState<{ b: Block; o?: Block }>(),
    [stored, S] = useState(true);
  const close = () => M("");
  const settings = (i = 0) => {
    setTab(i);
    M("settings");
  };
  useEffect(() => {
    if (!state.plans.length) return;
    try {
      localStorage.setItem(key, JSON.stringify(state));
      S(true);
    } catch {
      S(false);
    }
  }, [state]);
  const update = (p: Plan) =>
    set({ plans: plans.map((a, i) => (i === current ? p : a)), current });
  const save = (plan: Plan) => {
    update(plan);
    close();
  };
  const go = (n: number) => {
    P(n);
    close();
    window.scrollTo(0, 0);
  };
  const choose = (current: number) => {
    set({ current, plans });
    go(0);
  };
  const add = (plan: Plan) => {
    set(({ plans }) => {
      let name = plan.name,
        n = 2;
      while (plans.some((p) => p.name === name)) name = plan.name + " " + n++;
      return { plans: [...plans, { ...plan, name }], current: plans.length };
    });
    go(0);
  };

  if (!p || !r) {
    return (
      <>
        <header className="border-b bg-card">
          <div className="mx-auto flex h-19.5 w-11/12 max-w-304 items-center justify-between max-lg:h-14">
            <div className={wordmarkClass}>
              <Wordmark />
            </div>
            <ThemeMenu />
          </div>
        </header>
        <Welcome create={() => M("new")} showExample={() => add(initial)} />
        {modal === "new" && <NewPlan save={add} close={close} />}
      </>
    );
  }

  const download = (csv: boolean) => {
    const quote = (s: string | number) =>
      '"' +
      String(s)
        .replace(/^[=+@-]/, "'$&")
        .replaceAll('"', '""') +
      '"';
    const data = csv
      ? "\ufeff" +
        [
          ["Person", "Från", "Till", "Aktivitet", "Andel", "Nivå", "Uttag"],
          ...p.parents.flatMap((a, i) =>
            timeline(p, i).map((b) => [
              a.name,
              b.from,
              b.to,
              kinds[b.kind],
              b.part * 100 + " %",
              { none: "Ingen", high: "Sjukpenning", low: "Lägsta" }[b.level],
              {
                week: "Mån-fre",
                schedule: "Arbetsdagar",
                few: "Mån-ons",
                four: "Mån-tor",
                all: "Alla",
              }[b.days],
            ]),
          ),
          [],
          [
            "Månad",
            "Uppskattat netto",
            "Utgifter",
            "Resultat",
            "Sparande",
            "Inkomstbortfall",
          ],
          ...r.series.map((s) => [
            s.m,
            s.net,
            p.expenses,
            s.delta,
            s.saved,
            s.loss,
          ]),
          [],
          ...r.warnings.map((w) => [
            w.severity,
            w.d,
            w.title,
            w.action,
            sources[w.source],
          ]),
        ]
          .map((row) =>
            row.map((v) => (typeof v === "number" ? v : quote(v))).join(";"),
          )
          .join("\r\n")
      : JSON.stringify({ version: 1, plan: p, versions, result: r }, null, 2);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([data], {
        type: csv ? "text/csv;charset=utf-8" : "application/json",
      }),
    );
    link.download = "Famna-" + p.name + (csv ? ".csv" : ".json");
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    close();
  };
  return (
    <>
      <header className="border-b bg-card print:hidden">
        <div className="mx-auto flex h-19.5 w-11/12 max-w-304 items-center justify-between gap-5 max-xl:gap-1.5 max-lg:h-auto max-lg:flex-wrap max-lg:py-2.25">
          <button
            className={wordmarkClass}
            onClick={() => go(0)}
            aria-label="Famna, startsida"
          >
            <Wordmark />
          </button>
          <nav className="mr-auto flex items-center gap-1.5 max-xl:gap-0 xl:ml-16 max-lg:order-3 max-lg:basis-full max-lg:justify-between">
            {nav.map((s, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={i}
                  aria-current={page === i ? "page" : undefined}
                  onClick={() => go(i)}
                  className={cn(
                    "flex items-center gap-2.25 rounded-lg px-4 py-3 font-medium whitespace-nowrap text-label max-xl:px-2.25 max-xl:py-2.75 max-lg:flex-1 max-lg:justify-center max-md:flex-col max-md:gap-1 max-md:px-0.75 max-md:py-1.75 max-md:text-xs max-xs:text-2xs",
                    page === i
                      ? "bg-secondary font-semibold text-secondary-foreground"
                      : "hover:bg-muted",
                  )}
                >
                  <Icon className="size-4.5" />
                  {s}
                </button>
              );
            })}
            <Glossary />
          </nav>
          <div className="flex items-center gap-1.25 max-sm:gap-0">
            <Button
              variant="ghost"
              onClick={() => settings()}
              className="gap-2.25 font-medium whitespace-nowrap text-label hover:text-label max-sm:text-xs max-xl:px-2"
            >
              <SlidersHorizontal
                data-icon="inline-start"
                className="size-4.5"
              />
              Grunduppgifter
            </Button>
            <ThemeMenu />
            <Button
              size="icon"
              aria-label="Hjälp och källor"
              variant="ghost"
              onClick={() => M("help")}
              className="gap-2.25 font-medium whitespace-nowrap text-label hover:text-label max-sm:text-xs"
            >
              <CircleHelp className="size-5" />
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-11/12 max-w-304 flex-col gap-5.5 pt-9 pb-6 max-md:gap-4 max-md:pt-6 print:w-full">
        <div className="mb-1.25 flex items-center justify-between gap-3 max-lg:flex-wrap max-md:m-0 max-md:gap-4">
          <div className="flex min-w-0 items-center gap-4.5 max-lg:gap-3 max-md:w-full max-md:justify-between">
            <h1>{page === 0 ? "Vår ledighetsplan" : nav[page]}</h1>
            <Button
              variant="outline"
              onClick={() => M("plans")}
              className="h-9 max-w-57.5 px-3 text-caption font-medium wrap-anywhere whitespace-normal text-label hover:text-label max-sm:h-auto max-sm:min-h-8 max-sm:max-w-2/5 max-sm:gap-1 max-sm:px-1.75 max-sm:text-xs"
            >
              <Layers data-icon="inline-start" />
              {p.name}
              <ChevronDown data-icon="inline-end" />
            </Button>
          </div>
          <div className="flex items-center gap-3 max-md:w-full max-md:justify-between max-sm:gap-1.5 print:hidden">
            <Button
              variant="outline"
              onClick={() => M("new")}
              className="h-11 rounded-lg px-4 font-semibold max-lg:h-9.5 max-lg:px-3 max-lg:text-caption max-md:min-w-0 max-md:flex-1 max-sm:gap-1 max-sm:px-1.5 max-xs:text-xs"
            >
              <Plus className="size-4.5 max-sm:size-4" />
              Ny plan
            </Button>
            <Button
              variant="outline"
              onClick={() => M("export")}
              className="h-11 rounded-lg px-4 font-semibold max-lg:h-9.5 max-lg:px-3 max-lg:text-caption max-md:min-w-0 max-md:flex-1 max-sm:gap-1 max-sm:px-1.5 max-xs:text-xs"
            >
              <Download
                data-icon="inline-start"
                className="size-4.5 max-sm:size-4"
              />
              Exportera
            </Button>
            <Button
              onClick={() => go(page === 2 ? 0 : 2)}
              className="h-11 rounded-lg px-4 font-semibold max-lg:h-9.5 max-lg:px-3 max-lg:text-caption max-md:min-w-0 max-md:flex-1 max-sm:gap-1 max-sm:px-1.5 max-xs:text-xs shadow-sm"
            >
              <Sparkles
                data-icon="inline-start"
                className="size-4.5 max-sm:size-4"
              />
              {page === 2 ? "Till planering" : "Optimera plan"}
            </Button>
          </div>
        </div>
        {!stored && (
          <Alert variant="destructive">
            <AlertDescription>
              Lagring är blockerad eller full. Exportera planen innan du lämnar
              sidan.
            </AlertDescription>
          </Alert>
        )}
        {r.invalid && (
          <Alert variant="destructive">
            <TriangleAlert />
            <AlertDescription>
              Planen innehåller ogiltiga uttag. Beloppen kan vara fel.{" "}
              <GlossaryText>
                {r.warnings.find((w) => w.severity === "Ogiltig")?.title}
              </GlossaryText>
              <Button variant="outline" size="sm" onClick={() => M("issues")}>
                Granska planen
              </Button>
            </AlertDescription>
          </Alert>
        )}
        {page === 0 && (
          <>
            <Metrics p={p} r={r} />
            <Timeline
              openPerson={(i) => settings(i + 1)}
              key={current + p.start + p.until}
              p={p}
              edit={(b, o) => {
                E({ b, o });
                M("edit");
              }}
            />
            <div className="grid grid-cols-5 gap-5.5 max-xl:gap-4 max-lg:grid-cols-1">
              <Chart p={p} r={r} go={() => go(1)} />
              <Split p={p} r={r} open={() => M("balance")} />
            </div>
            <Review p={p} r={r} />
          </>
        )}
        {page === 1 && (
          <Finance key={current + p.start + p.parents.length} p={p} r={r} />
        )}
        {page === 2 && (
          <Compare
            key={JSON.stringify(p)}
            p={p}
            r={r}
            all={plans}
            add={add}
            choose={choose}
          />
        )}
        {page === 3 && (
          <Panel>
            <h2 className="mb-4">Att göra inför ledigheten</h2>
            <p className="mb-5">
              Datum baseras på era uppgifter. Kontrollera avtalsvillkor,
              kommunens regler och ansökningstider när planen ändras.
            </p>
            {checklist(p).map(([d, title, detail, source]) => {
              const id = title + d,
                done = p.done.includes(id);
              return (
                <div
                  className="group/task flex items-start justify-between gap-3 border-t py-4 max-md:flex-col-reverse max-md:gap-1.5"
                  key={id}
                >
                  <div>
                    <Tick
                      label={title}
                      done={done}
                      v={done}
                      set={(v) =>
                        update({
                          ...p,
                          done: v
                            ? [...p.done, id]
                            : p.done.filter((s) => s !== id),
                        })
                      }
                    />
                    <p className="mt-1 ml-6 text-caption">
                      <GlossaryText>{detail}</GlossaryText>{" "}
                      <SourceLink name={source} />
                    </p>
                  </div>
                  <b className="font-semibold whitespace-nowrap">{format(d)}</b>
                </div>
              );
            })}
          </Panel>
        )}
        <footer className="flex items-center justify-between gap-3 py-0.5 text-caption leading-relaxed text-muted-foreground max-md:flex-col max-md:items-start print:hidden">
          <div className="flex flex-wrap gap-x-5">
            <span className="flex items-center gap-1.75">
              <ShieldCheck className="size-4" />
              {stored ? "Sparad lokalt" : "Ej sparad"}
            </span>
            <span>Alla belopp är uppskattningar</span>
          </div>
          <SourceLink name="Räkna på föräldrapenning">
            Jämför hos Försäkringskassan
          </SourceLink>
        </footer>
      </main>
      {modal === "new" && <NewPlan save={add} close={close} />}
      {modal === "settings" && (
        <Settings startTab={settingsTab} p={p} save={save} close={close} />
      )}
      {modal === "edit" && edit && (
        <Editor p={p} save={save} close={close} b={edit.b} original={edit.o} />
      )}
      {modal === "plans" && (
        <Scenarios
          create={() => M("new")}
          {...{ plans, current, save, add, choose, close }}
          remove={() => {
            set({ plans: plans.filter((_, i) => i !== current), current: 0 });
            close();
          }}
        />
      )}
      {modal === "balance" && (
        <Modal
          title="Fördelning av dagar"
          desc="Uttagna och återstående dagar per person."
          close={close}
        >
          <Balances p={p} r={r} />
          <Button onClick={() => settings(p.parents.length + 1)}>
            Ändra dagfördelningen
            <ArrowRight />
          </Button>
        </Modal>
      )}
      {modal === "issues" && (
        <Modal
          title="Granska planen"
          desc="Öppna varje varning för åtgärd och källa."
          close={close}
        >
          <Review p={p} r={r} stacked />
        </Modal>
      )}
      {modal === "export" && (
        <Modal
          close={close}
          title="Exportera plan"
          desc="Exporten kan innehålla känsliga uppgifter. Spara filen på en säker plats. Alla belopp är uppskattningar."
        >
          <Button onClick={() => download(true)}>
            <FileSpreadsheet />
            Perioder och månadsbudget (.csv)
          </Button>
          <Button variant="outline" onClick={() => download(false)}>
            <FileJson />
            Hela beräkningen med indata (.json)
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              close();
              setTimeout(() => window.print(), 150);
            }}
          >
            <Printer />
            Skriv ut denna vy eller spara som PDF
          </Button>
        </Modal>
      )}
      {modal === "help" && (
        <Modal
          title="Kom igång med Famna"
          desc="Välj Ny plan för att lägga till familjen. Med Duplicera behåller du uppgifter och perioder från en befintlig plan."
          close={close}
        >
          <ol className="list-decimal pl-4.5 leading-relaxed">
            <li>
              <GlossaryText>
                Fyll i Grunduppgifter. Kontrollera lönen, SGI och avtalet för
                var och en.
              </GlossaryText>
            </li>
            <li>
              Klicka på ett namn för att ändra personens uppgifter. Klicka på
              ett färgat fält för att redigera en period. Klicka på en månad för
              att zooma in. I vecko- och dagsvyn redigeras bara den valda delen
              av perioden. Tomma perioder fylls med ordinarie arbete.
            </li>
            <li>
              Lås perioder och välj Optimera plan för att prova alternativ.
              Granska risker och jämför med Försäkringskassan före ansökan.
            </li>
          </ol>
          <p>
            <GlossaryText>
              Föräldrapenning är ersättning från Försäkringskassan. Föräldralön
              kan tillkomma genom arbetsgivaren. Sjukpenningnivån beror på SGI.
              Lägstanivån ger 180 kr per hel dag.
            </GlossaryText>
          </p>
          <p>
            Inga personliga belopp är verifierade. Reglerna avser svenska
            standardfall från 2024. Belopp från 2027 behandlas som prognoser.
            Uppgifterna sparas lokalt i webbläsaren på enheten.
          </p>
          <SourceLink name="Räkna på föräldrapenning">
            Jämför hos Försäkringskassan
          </SourceLink>
          <details>
            <summary className="font-semibold">
              Regelversioner och källor
            </summary>
            {versions.map((v) => (
              <p key={v.from} className="my-2 text-caption">
                <GlossaryText>
                  {v.from} · Prisbasbelopp {kr(v.base)}, {v.doubles}{" "}
                  dubbeldagar, ansökan för 10-dagar inom {v.apply} dagar.{" "}
                  {v.bridge ? "Anslutningskrav på båda nivåerna." : ""}
                </GlossaryText>
              </p>
            ))}
            {Object.keys(sources).map((name) => (
              <div key={name}>
                <SourceLink name={name as Source} />
              </div>
            ))}
          </details>
          <Button onClick={() => settings()}>Öppna grunduppgifter</Button>
        </Modal>
      )}
    </>
  );
}
function Scenarios({
  create,
  plans,
  current,
  save,
  add,
  choose,
  close,
  remove,
}: {
  create: () => void;
  plans: Plan[];
  current: number;
  save: (p: Plan) => void;
  add: (p: Plan) => void;
  choose: (n: number) => void;
  close: () => void;
  remove: () => void;
}) {
  const p = plans[current],
    [name, N] = useState(p.name),
    [confirm, D] = useState(false);
  return (
    <Modal
      title="Mina scenarier"
      desc="Ändringar sparas automatiskt i det valda scenariot på denna enhet."
      close={close}
    >
      {plans.map((a, i) => (
        <Button
          key={i}
          variant={i === current ? "secondary" : "outline"}
          onClick={() => choose(i)}
        >
          {i === current && <Check />}
          {a.name}
        </Button>
      ))}
      <FieldGroup>
        <Text label="Scenarionamn" v={name} set={N} />
      </FieldGroup>
      <div className="flex flex-wrap items-center justify-end gap-2.5">
        <Button
          disabled={!name.trim()}
          variant="outline"
          onClick={() => save({ ...p, name: name.trim() })}
        >
          Byt namn
        </Button>
        <Button
          disabled={!name.trim()}
          onClick={() =>
            add({ ...p, name: name === p.name ? p.name + " – kopia" : name })
          }
        >
          <Copy />
          Duplicera
        </Button>
      </div>
      <Button variant="outline" onClick={create}>
        <Plus />
        Ny plan
      </Button>
      {plans.length > 1 && (
        <Button
          variant={confirm ? "destructive" : "ghost"}
          onClick={() => (confirm ? remove() : D(true))}
        >
          <Trash2 />
          {confirm ? "Bekräfta borttagning" : "Ta bort " + p.name}
        </Button>
      )}
    </Modal>
  );
}
