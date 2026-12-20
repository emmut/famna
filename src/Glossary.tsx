import { useId, useRef, useState } from "react";
import { BookOpen } from "lucide-react";
import { Button } from "./components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "./components/ui/field";
import { Input } from "./components/ui/input";
import { searchGlossary } from "./domain/glossary";
import type { Source } from "./domain/rules";
import { SourceLink } from "./shared";

const sourceLabels: Partial<Record<Source, string>> = {
  Försäkringskassan: "Försäkringskassan om föräldrapenning",
  SGI: "Försäkringskassan om SGI",
  "10-dagar": "Försäkringskassan om 10-dagar",
  Dubbeldagar: "Försäkringskassan om dubbeldagar",
  Barnbidrag: "Försäkringskassan om barnbidrag och flerbarnstillägg",
  "Överföring av dagar": "Försäkringskassan om att föra över dagar",
};

export function Glossary() {
  const [query, setQuery] = useState("");
  const searchId = useId();
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const entries = searchGlossary(query);

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) setQuery("");
      }}
    >
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            className="gap-2.25 px-4 max-xl:px-2.25 max-lg:flex-1 max-md:h-auto max-md:flex-col max-md:gap-1 max-md:px-0.75 max-md:py-1.75 max-md:text-xs max-xs:text-2xs"
          />
        }
      >
        <BookOpen data-icon="inline-start" aria-hidden="true" />
        Ordlista
      </DialogTrigger>
      <DialogContent
        initialFocus={() => input.current}
        className="max-h-[min(85dvh,42rem)] grid-rows-[auto_auto_minmax(0,1fr)] overflow-hidden rounded-2xl p-7 shadow-2xl ring-0 max-md:p-5.5 max-sm:p-4.5 sm:max-w-155"
      >
        <DialogHeader className="pr-5">
          <DialogTitle className="font-display text-lg leading-snug font-extrabold tracking-tight sm:text-xl">
            Ordlista
          </DialogTitle>
          <DialogDescription className="leading-relaxed">
            Begrepp om föräldraledighet, dagar och ekonomi. Följ källänken för
            aktuella villkor.
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={searchId} className="text-caption">
              Sök begrepp
            </FieldLabel>
            <Input
              ref={input}
              id={searchId}
              type="search"
              placeholder="Exempelvis föräldralön eller SGI"
              className="h-10"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                if (results.current) results.current.scrollTop = 0;
              }}
            />
          </Field>
        </FieldGroup>
        <div
          ref={results}
          className="overflow-y-auto overscroll-contain border-t pr-2"
        >
          <p role="status" className={entries.length ? "sr-only" : "py-4"}>
            {entries.length
              ? `${entries.length} ${entries.length === 1 ? "träff" : "träffar"}`
              : "Inga begrepp matchar sökningen."}
          </p>
          <dl className="divide-y">
            {entries.map(({ term, description, source }) => (
              <div key={term} className="flex flex-col gap-1 py-3.5">
                <dt className="font-semibold">{term}</dt>
                <dd className="flex flex-col items-start gap-1.5 leading-relaxed">
                  <p>{description}</p>
                  <SourceLink name={source}>
                    {sourceLabels[source] ?? source}
                  </SourceLink>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </DialogContent>
    </Dialog>
  );
}
