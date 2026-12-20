import { Plus, Trash2 } from "lucide-react";
import { FormNote } from "./components/form-grid";
import { Button } from "./components/ui/button";
import { Text, Select, Tick, SourceLink } from "./shared";
import {
  newAdult,
  setGuardians,
  usesPlan,
  type Plan,
  type Parent,
} from "./domain/model";

export function Family({ p, set }: { p: Plan; set: (p: Plan) => void }) {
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
    set(setGuardians(p, n === 1 ? 1 : 2));
  };
  return (
    <div className="col-span-full grid min-w-0 grid-cols-1 gap-3">
      <FormNote>
        En eller två vårdnadshavare får barnets 480 dagar. Fler föräldrar och
        närstående kan vara med och få dagar överförda.
      </FormNote>
      <Select
        label="Antal vårdnadshavare"
        options={{
          1: "En vårdnadshavare (ensamstående)",
          2: "Två vårdnadshavare",
        }}
        v={String(p.guardians)}
        set={(v) => guardians(+v)}
      />
      {p.guardians === 2 &&
        !!p.parents[1] &&
        (!!p.parents[1].name.trim() ||
          usesPlan(p, 1) ||
          !!p.transfer ||
          !!p.lowTransfer) && (
          <FormNote>
            Väljer du en vårdnadshavare tas person 2, personens perioder och
            överföringar mellan vårdnadshavarna bort från planen.
          </FormNote>
        )}
      {p.parents.map((a, i) => {
        const extra = i >= p.guardians;
        const inUse =
          p.blocks.some((b) => b.who === i) ||
          a.usedHigh ||
          a.usedLow ||
          a.grants.some((g) => g.high || g.low);
        return (
          <div
            key={i}
            className="grid min-w-0 grid-cols-1 gap-3 rounded-xl border p-3.5"
          >
            <div className="flex items-end gap-2">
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
                glossaryOptions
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
              <FormNote>
                Ta bort perioder, tidigare uttag och överföringar för att kunna
                ta bort personen.
              </FormNote>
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
      <FormNote>
        Valet används för uttag före födseln och för 10-dagar. Kontrollera vem
        som räknas som förälder hos Försäkringskassan.{" "}
        <SourceLink name="Överföring av dagar" />
      </FormNote>
    </div>
  );
}
