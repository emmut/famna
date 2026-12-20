import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  CalendarRange,
  ShieldCheck,
} from "lucide-react";
import { cn } from "cn";
import { Family } from "./Family";
import { FormActions, FormGrid, FormNote } from "./components/form-grid";
import { Panel } from "./components/panel";
import { Button } from "./components/ui/button";
import { FieldError, FieldLegend, FieldSet } from "./components/ui/field";
import { municipalities } from "./domain/calculate";
import { newPlan, type Parent, type Plan } from "./domain/model";
import { Modal, Num, Select, Text } from "./shared";

export function Welcome({
  create,
  showExample,
}: {
  create: () => void;
  showExample: () => void;
}) {
  return (
    <main className="mx-auto flex w-11/12 max-w-190 flex-col gap-7 py-12 sm:py-20">
      <h1 className="text-center sm:text-4xl">Planera föräldraledigheten</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <Panel className="flex flex-col items-start gap-3">
          <div className="rounded-xl bg-secondary p-2.5 text-secondary-foreground">
            <CalendarPlus aria-hidden="true" className="size-6" />
          </div>
          <h2>Egen plan</h2>
          <p>Guiden hjälper dig att lägga in datum, familj och ekonomi.</p>
          <Button className="mt-auto" onClick={create}>
            Skapa ny plan <ArrowRight data-icon="inline-end" />
          </Button>
        </Panel>
        <Panel className="flex flex-col items-start gap-3">
          <div className="rounded-xl bg-muted p-2.5 text-muted-foreground">
            <CalendarRange aria-hidden="true" className="size-6" />
          </div>
          <h2>Exempelplan</h2>
          <p>
            Utforska en ifylld tidslinje och se hur ledigheten påverkar
            ekonomin.
          </p>
          <Button variant="outline" className="mt-auto" onClick={showExample}>
            Visa exempeldata
          </Button>
        </Panel>
      </div>
      <p className="flex items-center justify-center gap-2 text-caption">
        <ShieldCheck aria-hidden="true" className="size-4 shrink-0" />
        Planer sparas i den här webbläsaren.
      </p>
    </main>
  );
}

const steps = ["Plan och datum", "Vilka är med i planen?", "Ekonomi"];
const municipalityOptions = Object.fromEntries(
  municipalities.map((city) => [city, city]),
);

export function NewPlan({
  save,
  close,
}: {
  save: (p: Plan) => void;
  close: () => void;
}) {
  const [p, set] = useState(newPlan);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const last = step === steps.length - 1;

  useEffect(() => {
    heading.current?.focus();
  }, [step]);

  function move(next: number) {
    setError("");
    setStep(next);
  }

  function advance() {
    if (step === 0 && !p.name.trim()) {
      setError("Ange ett namn på planen.");
      return;
    }
    if (step === 0 && !p.due) {
      setError("Ange beräknad födsel.");
      return;
    }
    if (step === 1 && p.parents.some((a) => !a.name.trim())) {
      setError("Ange ett namn för varje person i planen.");
      return;
    }
    if (step === 1 && !p.parents.some((a) => a.household)) {
      setError("Välj minst en person för hushållets ekonomi.");
      return;
    }
    if (last) {
      save({
        ...p,
        name: p.name.trim(),
        parents: p.parents.map((a) => ({ ...a, name: a.name.trim() })),
      });
    } else {
      move(step + 1);
    }
  }

  function changePerson(i: number, patch: Partial<Parent>) {
    set({
      ...p,
      parents: p.parents.map((person, j) =>
        j === i ? { ...person, ...patch } : person,
      ),
    });
  }

  return (
    <Modal
      title="Ny plan"
      desc={`Steg ${step + 1} av ${steps.length}`}
      close={close}
    >
      <div aria-hidden="true" className="flex gap-2">
        {steps.map((label, i) => (
          <span
            key={label}
            className={cn(
              "h-1 flex-1 rounded-full",
              i <= step ? "bg-primary" : "bg-muted",
            )}
          />
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          advance();
        }}
      >
        <h3 ref={heading} tabIndex={-1} className="mb-3 outline-none">
          <span className="sr-only">
            Steg {step + 1} av {steps.length}.{" "}
          </span>
          {steps[step]}
        </h3>
        <FormGrid key={step}>
          {step === 0 && (
            <>
              <Text
                required
                label="Planens namn"
                v={p.name}
                set={(name) => set({ ...p, name })}
              />
              <Text
                required
                label="Beräknad födsel"
                type="date"
                min="2024-01-01"
                max="2048-12-31"
                v={p.due}
                set={(due) => {
                  const { start, school, until } = newPlan(due);
                  set({ ...p, due, start, school, until });
                }}
              />
              <FormNote className="col-span-full">
                Planen börjar på beräknad födsel och löper i 16 månader. Du kan
                ändra perioden under Grunduppgifter.
              </FormNote>
            </>
          )}
          {step === 1 && <Family p={p} set={set} />}
          {last && (
            <>
              <FormNote className="col-span-full">
                Ekonomin är valfri. Du kan fylla i beloppen senare under
                Grunduppgifter. SGI är den sjukpenninggrundande årsinkomsten.
              </FormNote>
              <Num
                label="Utgifter (kr/mån)"
                v={p.expenses}
                required={false}
                set={(expenses) => set({ ...p, expenses })}
              />
              <Num
                label="Sparande (kr)"
                v={p.savings}
                required={false}
                set={(savings) => set({ ...p, savings })}
              />
              {p.parents.map((person, i) => (
                <FieldSet key={i} className="col-span-full">
                  <FieldLegend className="wrap-anywhere">
                    {person.name.trim()}
                  </FieldLegend>
                  <FormGrid>
                    <Num
                      label="Heltidslön (kr/mån)"
                      v={person.salary}
                      required={false}
                      set={(salary) => changePerson(i, { salary })}
                    />
                    <Num
                      label="SGI (kr/år)"
                      v={person.sgi}
                      required={false}
                      set={(sgi) => changePerson(i, { sgi })}
                    />
                    <Select
                      label="Kommun"
                      v={person.city}
                      options={municipalityOptions}
                      set={(city) => changePerson(i, { city })}
                    />
                  </FormGrid>
                </FieldSet>
              ))}
            </>
          )}
        </FormGrid>
        {error && <FieldError className="mt-3">{error}</FieldError>}
        <FormActions>
          {step === 0 ? (
            <Button type="button" variant="outline" onClick={close}>
              Avbryt
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => move(step - 1)}
            >
              <ArrowLeft data-icon="inline-start" /> Tillbaka
            </Button>
          )}
          <Button type="submit">
            {last ? "Skapa plan" : "Nästa"}
            <ArrowRight data-icon="inline-end" />
          </Button>
        </FormActions>
      </form>
    </Modal>
  );
}
