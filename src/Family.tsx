import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { FieldGroup } from "./components/ui/field";
import { Button } from "./components/ui/button";
import { Modal, Text, Select, Tick, SourceLink } from "./shared";
import { newAdult, newPlan, type Plan, type Parent } from "./domain/model";
import { shift, plus } from "./domain/dates";

export function Family({
  p,
  set,
  creating = false,
}: {
  p: Plan;
  set: (p: Plan) => void;
  creating?: boolean;
}) {
  const change = (i: number, patch: Partial<Parent>) =>
    set({
      ...p,
      parents: p.parents.map((a, j) => (i === j ? { ...a, ...patch } : a)),
    });
  const remove = (i: number) =>
    set({
      ...p,
      parents: p.parents.filter((_, j) => i !== j),
      birthing:
        p.birthing === i ? -1 : p.birthing > i ? p.birthing - 1 : p.birthing,
      blocks: p.blocks.map((b) => (b.who > i ? { ...b, who: b.who - 1 } : b)),
    });
  const guardians = (n: number) => {
    const parents = [...p.parents];
    let birthing = p.birthing;
    if (n === 1 && !parents[1].name.trim() && creating) {
      parents.splice(1, 1);
      if (birthing === 1) birthing = -1;
      else if (birthing > 1) birthing--;
    } else if (n === 2 && parents.length === 1) parents.push(newAdult());
    else if (n === 2) parents[1] = { ...parents[1], other: false };
    set({ ...p, guardians: n, parents, birthing });
  };
  const shared =
    p.transfer ||
    p.lowTransfer ||
    p.parents.some((a) => a.grants.some((g) => g.high || g.low));
  return (
    <div className="wide family">
      <h3>Vilka är med i planen?</h3>
      <p>
        En eller två vårdnadshavare får barnets 480 dagar. Fler föräldrar och
        närstående kan vara med och få dagar överförda.
      </p>
      {shared ? (
        <p>
          Återställ överföringarna under Dagar innan du ändrar antalet
          vårdnadshavare.
        </p>
      ) : (
        <Select
          label="Antal vårdnadshavare"
          options={{ 1: "En vårdnadshavare", 2: "Två vårdnadshavare" }}
          v={String(p.guardians)}
          set={(v) => guardians(+v)}
        />
      )}
      {p.parents.map((a, i) => {
        const extra = i >= p.guardians;
        const inUse =
          p.blocks.some((b) => b.who === i) ||
          a.usedHigh ||
          a.usedLow ||
          a.grants.some((g) => g.high || g.low);
        return (
          <div key={i} className="member">
            <div className="member-name">
              <Text
                required
                label={
                  extra
                    ? "Namn på person " + (i + 1)
                    : "Namn på vårdnadshavare " + (i + 1)
                }
                v={a.name}
                set={(name) => change(i, { name })}
              />
              {extra && !inUse && (
                <Button
                  aria-label={"Ta bort " + (a.name || "person " + (i + 1))}
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={() => remove(i)}
                >
                  <Trash2 />
                </Button>
              )}
            </div>
            {extra && (
              <Select
                label="Roll för dagöverföring"
                options={{
                  parent: "Förälder, sambo eller sammanboende make/maka",
                  other: "Annan närstående",
                }}
                v={a.other ? "other" : "parent"}
                set={(v) => change(i, { other: v === "other" })}
              />
            )}
            <Tick
              label="Ingår i hushållets ekonomi"
              v={a.household}
              set={(household) => change(i, { household })}
            />
            {extra && !!inUse && (
              <p>
                Ta bort perioder, tidigare uttag och överföringar för att kunna
                ta bort personen.
              </p>
            )}
          </div>
        );
      })}
      <Button
        type="button"
        variant="outline"
        onClick={() =>
          set({ ...p, parents: [...p.parents, newAdult("", true)] })
        }
      >
        <Plus /> Lägg till person
      </Button>
      <Select
        label="Vem föder barnet?"
        v={String(p.birthing)}
        options={{
          ...Object.fromEntries(
            p.parents.map((a, i) => [i, a.name || "Person " + (i + 1)]),
          ),
          "-1": "Ej angivet eller annan person",
        }}
        set={(v) => set({ ...p, birthing: +v })}
      />
      <p>
        Valet används för uttag före födseln och för 10-dagar. Kontrollera vem
        som räknas som förälder hos Försäkringskassan.{" "}
        <SourceLink name="Överföring av dagar" />
      </p>
    </div>
  );
}
export function NewPlan({
  save,
  close,
}: {
  save: (p: Plan) => void;
  close: () => void;
}) {
  const [p, set] = useState(() =>
    newPlan(new Date().toLocaleDateString("sv-SE")),
  );
  const valid =
    p.name.trim() &&
    p.parents.every((a) => a.name.trim()) &&
    p.parents.some((a) => a.household) &&
    p.start;
  return (
    <Modal
      title="Ny plan"
      desc="Börja med en tom tidslinje. Du kan fylla i ekonomi, avtal och dagar under Grunduppgifter."
      close={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid)
            save({
              ...p,
              name: p.name.trim(),
              parents: p.parents.map((a) => ({ ...a, name: a.name.trim() })),
            });
        }}
      >
        <FieldGroup className="formgrid">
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
            v={p.start}
            set={(start) => {
              const school = start ? shift(start, 16) : "";
              set({
                ...p,
                start,
                due: start,
                school,
                until: school ? plus(school, -1) : "",
              });
            }}
          />
          <p className="wide">
            Planen börjar på födelsedatumet och löper i 16 månader. Båda datumen
            kan ändras senare.
          </p>
          <Family creating p={p} set={set} />
          {!p.parents.some((a) => a.household) && (
            <p className="wide">Välj minst en person för hushållets ekonomi.</p>
          )}
        </FieldGroup>
        <div className="actions">
          <Button type="button" variant="outline" onClick={close}>
            Avbryt
          </Button>
          <Button type="submit" disabled={!valid}>
            Skapa plan
          </Button>
        </div>
      </form>
    </Modal>
  );
}
