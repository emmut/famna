import { useState, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  LockKeyhole,
  Baby,
  BriefcaseBusiness,
  Palmtree,
  Heart,
  UsersRound,
  School,
  Sun,
} from "lucide-react";
import { Button } from "./components/ui/button";
import { Avatar, AvatarFallback } from "./components/ui/avatar";
import { Segments } from "./shared";
import { Panel } from "./components/panel";
import { GlossaryText } from "./GlossaryText";
import { cn } from "cn";
import {
  month,
  months,
  format,
  diff,
  shift,
  monday,
  plus,
} from "./domain/dates";
import {
  kinds,
  timeline,
  block,
  type Plan,
  type Block,
  type Kind,
} from "./domain/model";
const icons = {
  leave: Baby,
  work: BriefcaseBusiness,
  vacation: Palmtree,
  birth: Heart,
  double: UsersRound,
  free: Sun,
  intro: School,
};
// Full class names so Tailwind can find them.
const colors: Record<Kind, { fill: string; swatch: string }> = {
  leave: {
    fill: "bg-leave text-leave-ink",
    swatch: "bg-leave-swatch",
  },
  work: {
    fill: "bg-work text-work-ink",
    swatch: "bg-work-swatch",
  },
  vacation: {
    fill: "bg-vacation text-vacation-ink",
    swatch: "bg-vacation-swatch",
  },
  birth: {
    fill: "bg-birth text-birth-ink",
    swatch: "bg-birth-swatch",
  },
  intro: {
    fill: "bg-intro text-intro-ink",
    swatch: "bg-intro-swatch",
  },
  free: {
    fill: "bg-free text-free-ink",
    swatch: "bg-free-swatch",
  },
  double: {
    fill: "bg-double text-double-ink",
    swatch: "bg-double-swatch",
  },
};
export function Face({ i }: { i: number }) {
  return (
    <Avatar
      aria-label={"Förälder " + (i + 1)}
      className="size-10 flex-none overflow-hidden max-md:size-7.5"
    >
      <AvatarFallback className={i ? "bg-emerald-100" : "bg-blue-100"}>
        <svg viewBox="0 0 48 48" aria-hidden="true" className="w-full">
          {i === 0 ? (
            <>
              <path
                fill="#533532"
                d="M6 48Q3 41 8 26C6 12 13 5 23 5Q38 4 38 24L43 48"
              />
              <path fill="#4586da" d="M5 48Q7 36 24 36Q39 36 43 48" />
            </>
          ) : (
            <path fill="#2c9188" d="M4 48Q7 35 24 36Q40 35 44 48" />
          )}
          <path d="M19 30V38Q24 44 29 38V30" fill="#ec9f77" />
          <path
            fill="#ffc099"
            d="M13 21C8 18 8 27 14 27Q16 35 24 35Q32 35 34 27C40 26 39 18 35 21Q37 9 23 10Q11 10 13 21"
          />
          {i === 0 ? (
            <path
              fill="#533532"
              d="M12 25Q9 6 24 7Q38 7 36 24Q31 22 26 13Q22 19 13 21L14 27Z"
            />
          ) : (
            <path
              fill="#382e2c"
              d="M12 24Q7 16 11 11Q12 6 17 7Q21 2 26 5Q32 3 35 9Q41 13 35 24L33 16Q30 19 27 15Q19 19 15 16L13 24M14 26Q24 39 34 26Q33 36 24 36Q15 36 14 26"
            />
          )}
          <g fill="#382e2a">
            <ellipse cx="19" cy="23" rx="1.2" ry="1.6" />
            <ellipse cx="29" cy="23" rx="1.2" ry="1.6" />
          </g>
          <path
            d="M21 28Q24 31 27 28M17 20L20 19M28 19L31 20"
            fill="none"
            stroke="#573930"
            strokeLinecap="round"
          />
          <g fill="#f59078">
            <ellipse cx="17" cy="26" rx="2" ry="1" />
            <ellipse cx="31" cy="26" rx="2" ry="1" />
          </g>
        </svg>
      </AvatarFallback>
    </Avatar>
  );
}
export function Timeline({
  openPerson,
  p,
  edit,
}: {
  p: Plan;
  openPerson: (i: number) => void;
  edit: (b: Block, o?: Block) => void;
}) {
  const [zoom, Z] = useState(0),
    [cursor, C] = useState(p.start);
  const [small, S] = useState(false);
  useEffect(() => {
    const q = window.matchMedia("(width < 48rem)");
    const sync = () => S(q.matches);
    sync();
    q.addEventListener("change", sync);
    return () => q.removeEventListener("change", sync);
  }, []);
  const count = (small ? [4, 3, 4] : [12, 10, 14])[zoom],
    start = zoom === 0 ? month(cursor) : zoom === 1 ? monday(cursor) : cursor;
  const offset = (i: number) =>
    zoom === 0 ? shift(start, i) : plus(start, i * (zoom === 1 ? 7 : 1));
  const cols = Array.from({ length: count }, (_, i) => offset(i)),
    end = plus(offset(count), -1);
  const pos = (d: string) => {
    if (d <= start) return 0;
    if (d > end) return 100;
    const j = cols.findLastIndex((c) => c <= d);
    return (
      ((j + diff(cols[j], d) / diff(cols[j], offset(j + 1))) * 100) / count
    );
  };
  const title =
    !small && zoom === 0 && start.slice(5, 7) === "01"
      ? start.slice(0, 4)
      : format(
          start,
          zoom
            ? { month: "short", day: "numeric" }
            : { month: "short", year: "numeric" },
        ) +
        " – " +
        format(end, zoom ? undefined : { month: "short", year: "numeric" });
  const selectPeriod = (b: Block, original: Block | undefined, j: number) => {
    if (!zoom) {
      edit(b, original);
      return;
    }
    const from = cols[j] > b.from ? cols[j] : b.from,
      to = offset(j + 1) > b.to ? b.to : plus(offset(j + 1), -1);
    edit({ ...b, from, to });
  };
  const active = Object.keys(kinds).filter(
    (k) => k === "work" || p.blocks.some((b) => b.kind === k),
  ) as Kind[];
  return (
    <Panel className="overflow-hidden p-0 max-xl:p-0 max-sm:p-0">
      <div className="flex items-center gap-6 px-6 pt-5 pb-5 max-lg:gap-2.5 max-lg:p-4.5 max-md:flex-wrap max-md:justify-between max-sm:p-3.5">
        <h2>Tidslinje</h2>
        <div className="flex items-center gap-1.75">
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-md border-border text-label hover:text-label"
            aria-label="Föregående period"
            disabled={start <= p.start}
            onClick={() =>
              C(offset(-count) < p.start ? p.start : offset(-count))
            }
          >
            <ChevronLeft />
          </Button>
          <strong className="px-1 font-semibold max-md:text-xs">{title}</strong>
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-md border-border text-label hover:text-label"
            aria-label="Nästa period"
            disabled={end >= p.until}
            onClick={() => C(offset(count))}
          >
            <ChevronRight />
          </Button>
        </div>
        <div className="ml-auto flex items-center gap-4 max-lg:gap-2.5 max-md:w-full max-md:justify-between max-sm:gap-1.25 max-xs:flex-wrap print:hidden">
          <Segments
            value={zoom}
            set={Z}
            options={["Månad", "Vecka", "Dag"]}
            label="Tidsenhet"
          />
          <Button
            variant="outline"
            className="h-9 px-3.25 text-caption font-medium max-sm:gap-1 max-sm:px-2 max-sm:text-xs"
            onClick={() =>
              edit(
                block(
                  0,
                  start < p.start ? p.start : start,
                  offset(1) > p.until ? p.until : plus(offset(1), -1),
                  "leave",
                ),
              )
            }
          >
            <Plus data-icon="inline-start" />
            Lägg till period
          </Button>
        </div>
      </div>
      <div className="max-w-full overflow-x-auto">
        <div className="min-w-212 border-t max-md:min-w-0 print:min-w-0">
          <div className="flex h-11 border-b bg-page">
            <div className="w-39 shrink-0 max-lg:sticky max-lg:left-0 max-lg:z-1 max-lg:w-30 max-lg:bg-card max-md:w-23.5" />
            <div className="flex min-w-0 flex-1">
              {cols.map((c, j) => (
                <button
                  className="flex-1 border-l text-caption font-medium text-muted-foreground enabled:hover:bg-secondary enabled:hover:text-primary disabled:opacity-50 max-md:min-w-0 max-md:text-2xs"
                  key={c}
                  disabled={c > p.until || offset(j + 1) <= p.start}
                  onClick={() => {
                    C(c < p.start ? p.start : c);
                    Z(Math.min(zoom + 1, 2));
                  }}
                  title={"Visa " + format(c)}
                >
                  {zoom === 0
                    ? months[+c.slice(5, 7) - 1]
                    : zoom === 1
                      ? format(c, { day: "numeric", month: "short" })
                      : format(c, { weekday: "short", day: "numeric" })}
                </button>
              ))}
            </div>
          </div>
          {p.parents.map((a, i) => (
            <div className="flex h-21 border-b max-md:h-18" key={i}>
              <button
                type="button"
                className="group/identity flex w-39 shrink-0 items-center gap-2.75 overflow-hidden pl-6 max-lg:sticky max-lg:left-0 max-lg:z-1 max-lg:w-30 max-lg:gap-1.75 max-lg:bg-card max-lg:pl-3 max-md:w-23.5 max-md:gap-1.5 max-md:pl-2.25"
                aria-label={"Ändra uppgifter för " + a.name}
                title={"Ändra uppgifter för " + a.name}
                onClick={() => openPerson(i)}
              >
                {p.example && i < 2 ? (
                  <Face i={i} />
                ) : (
                  <Avatar
                    className="size-10 flex-none overflow-hidden max-md:size-7.5"
                    aria-hidden="true"
                  >
                    <AvatarFallback className="bg-primary/15 font-bold text-primary">
                      {a.name
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((s) => Array.from(s)[0])
                        .join("")
                        .toLocaleUpperCase("sv-SE")}
                    </AvatarFallback>
                  </Avatar>
                )}
                <strong className="truncate text-md font-semibold group-hover/identity:text-primary group-hover/identity:underline group-focus-visible/identity:text-primary group-focus-visible/identity:underline max-md:text-caption">
                  {a.name}
                </strong>
              </button>
              <div className="relative min-w-0 flex-1" data-timeline-lane>
                <div className="flex h-full">
                  {cols.map((c, j) => (
                    <button
                      className="flex-1 border-l text-caption font-medium text-muted-foreground enabled:hover:bg-secondary enabled:hover:text-primary disabled:opacity-50 max-md:min-w-0 max-md:text-2xs"
                      aria-label={a.name + " från " + format(c)}
                      key={c}
                      disabled={c > p.until || offset(j + 1) <= p.start}
                      onClick={() =>
                        edit(
                          block(
                            i,
                            c < p.start ? p.start : c,
                            offset(j + 1) > p.until
                              ? p.until
                              : plus(offset(j + 1), -1),
                            "leave",
                          ),
                        )
                      }
                    />
                  ))}
                </div>
                {timeline(p, i)
                  .filter((b) => b.to >= start && b.from <= end)
                  .map((b) => {
                    const width = pos(plus(b.to, 1)) - pos(b.from),
                      Icon = icons[b.kind];
                    const label =
                      kinds[b.kind] +
                      (b.part !== 1 ? " " + b.part * 100 + " %" : "");
                    const original = p.blocks.find(
                      (o) => o.who === i && o.from <= b.from && o.to >= b.to,
                    );
                    const title =
                      a.name +
                      " · " +
                      label +
                      " · " +
                      format(b.from) +
                      " – " +
                      format(b.to);
                    return (
                      <div
                        key={b.from}
                        className="absolute top-4 h-13 px-0.5 transition duration-150 hover:-translate-y-0.5 hover:brightness-98 hover:saturate-125 max-md:top-3.5 max-md:h-11"
                        style={{ left: pos(b.from) + "%", width: width + "%" }}
                      >
                        <span
                          className={cn(
                            "flex h-full items-center justify-center gap-2 overflow-hidden rounded-md font-semibold tracking-tight whitespace-nowrap max-md:gap-1.25 max-md:text-xs",
                            colors[b.kind].fill,
                          )}
                        >
                          <button
                            type="button"
                            className="flex-none before:absolute before:inset-x-0.5 before:inset-y-0 before:rounded-md focus-visible:outline-none focus-visible:before:outline-2 focus-visible:before:outline-offset-2 focus-visible:before:outline-ring"
                            title={title}
                            aria-label={title}
                            onClick={(e) => {
                              const rect = e.currentTarget
                                .closest("[data-timeline-lane]")!
                                .getBoundingClientRect();
                              const j = e.detail
                                ? Math.min(
                                    count - 1,
                                    Math.max(
                                      0,
                                      Math.floor(
                                        ((e.clientX - rect.x) * count) /
                                          rect.width,
                                      ),
                                    ),
                                  )
                                : Math.floor((pos(b.from) * count) / 100);
                              selectPeriod(b, original, j);
                            }}
                          >
                            {b.locked ? (
                              <LockKeyhole className="size-4.5 min-w-4" />
                            ) : (
                              <Icon className="size-4.5 min-w-4" />
                            )}
                          </button>
                          {width > (small ? 45 : 13) && (
                            <span className="pointer-events-none relative">
                              <GlossaryText>{label}</GlossaryText>
                            </span>
                          )}
                          {width > (small ? 95 : 23) && b.part === 1 && (
                            <small className="border-l border-current pl-2.25 text-xs leading-none font-medium opacity-90 max-md:hidden">
                              100 %
                            </small>
                          )}
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-6 px-6.5 py-5 text-caption text-label max-md:gap-x-4 max-md:gap-y-2.5 max-md:px-4.5 max-md:py-3.5 max-md:text-xs">
        {active.map((k) => (
          <span key={k} className="flex items-center gap-2">
            <i
              className={cn("inline-block size-3 rounded-sm", colors[k].swatch)}
            />
            <span>
              <GlossaryText>
                {k === "leave"
                  ? "Föräldraledighet"
                  : k === "birth"
                    ? "10-dagar vid födsel"
                    : kinds[k]}
              </GlossaryText>
            </span>
          </span>
        ))}
      </div>
    </Panel>
  );
}
