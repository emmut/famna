import { useEffect, useId, useRef, useState } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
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
import {
  glossaryEntryFromHash,
  glossaryHash,
  glossaryIndexHash,
  searchGlossary,
} from "./domain/glossary";
import type { Source } from "./domain/rules";
import { SourceLink } from "./shared";
import { GlossaryLink, GlossaryText } from "./GlossaryText";

const sourceLabels: Partial<Record<Source, string>> = {
  Försäkringskassan: "Försäkringskassan om föräldrapenning",
  SGI: "Försäkringskassan om SGI",
  "10-dagar": "Försäkringskassan om 10-dagar",
  Dubbeldagar: "Försäkringskassan om dubbeldagar",
  Barnbidrag: "Försäkringskassan om barnbidrag och flerbarnstillägg",
  "Överföring av dagar": "Försäkringskassan om att föra över dagar",
};

export function Glossary() {
  const hash = useLocation({ select: (location) => location.hash });
  const navigate = useNavigate();
  const linked =
    hash === glossaryIndexHash || hash.startsWith(glossaryIndexHash + "/");
  const [browsing, setBrowsing] = useState(false);
  const [query, setQuery] = useState("");
  const [lastOpenHash, setLastOpenHash] = useState(hash);
  const open = browsing || linked;
  if (open && hash !== lastOpenHash) setLastOpenHash(hash);
  const displayedHash = open ? hash : lastOpenHash;
  const linkedEntry = glossaryEntryFromHash(displayedHash);
  const searchId = useId();
  const title = useRef<HTMLHeadingElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const entries = searchGlossary(query);
  useEffect(() => {
    if (open) (linkedEntry ? title.current : input.current)?.focus();
  }, [displayedHash, open, linkedEntry]);

  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        setBrowsing(open);
        setQuery("");
        if (!open && linked) {
          void navigate({
            to: "/",
            hash: "",
            replace: true,
            resetScroll: false,
          });
        }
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
        initialFocus={() => (linkedEntry ? title.current : input.current)}
        className="max-h-[min(85dvh,42rem)] grid-rows-[auto_auto_minmax(0,1fr)] overflow-auto rounded-2xl p-7 shadow-2xl ring-0 max-md:p-5.5 max-sm:p-4.5 sm:max-w-155"
      >
        <DialogHeader className="pr-5">
          <DialogTitle
            ref={title}
            tabIndex={-1}
            className="font-display text-lg leading-snug font-extrabold tracking-tight outline-none sm:text-xl"
          >
            {linkedEntry?.term ?? "Ordlista"}
          </DialogTitle>
          <DialogDescription className="leading-relaxed">
            {linkedEntry ? (
              <GlossaryText excludeHash={displayedHash}>
                {linkedEntry.description}
              </GlossaryText>
            ) : (
              "Begrepp om föräldraledighet, dagar och ekonomi. Följ källänken för aktuella villkor."
            )}
          </DialogDescription>
        </DialogHeader>
        {linkedEntry ? (
          <div className="flex flex-col items-start gap-4">
            <SourceLink name={linkedEntry.source}>
              {sourceLabels[linkedEntry.source] ?? linkedEntry.source}
            </SourceLink>
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                void navigate({
                  to: "/",
                  hash: glossaryIndexHash,
                  hashScrollIntoView: false,
                  replace: true,
                  resetScroll: false,
                });
              }}
            >
              Visa hela ordlistan
            </Button>
          </div>
        ) : (
          <>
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
                {entries.map(({ id, term, description, source }) => (
                  <div key={id} className="flex flex-col gap-1 py-3.5">
                    <dt className="font-semibold">
                      <GlossaryLink hash={glossaryHash(id)}>
                        {term}
                      </GlossaryLink>
                    </dt>
                    <dd className="flex flex-col items-start gap-1.5 leading-relaxed">
                      <p>
                        <GlossaryText excludeHash={glossaryHash(id)}>
                          {description}
                        </GlossaryText>
                      </p>
                      <SourceLink name={source}>
                        {sourceLabels[source] ?? source}
                      </SourceLink>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
