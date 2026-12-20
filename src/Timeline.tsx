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
export function Face({ i }: { i: number }) {
  return (
    <Avatar aria-label={"Förälder " + (i + 1)} className={"face face" + i}>
      <AvatarFallback>
        <svg viewBox="0 0 48 48" aria-hidden="true">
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
    const q = window.matchMedia("(max-width:760px)");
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
    <section className="panel timeline">
      <div className="toolbar">
        <h2>Tidslinje</h2>
        <div className="arrows">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Föregående period"
            disabled={start <= p.start}
            onClick={() =>
              C(offset(-count) < p.start ? p.start : offset(-count))
            }
          >
            <ChevronLeft />
          </Button>
          <strong>{title}</strong>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Nästa period"
            disabled={end >= p.until}
            onClick={() => C(offset(count))}
          >
            <ChevronRight />
          </Button>
        </div>
        <div className="tools">
          <Segments
            value={zoom}
            set={Z}
            options={["Månad", "Vecka", "Dag"]}
            label="Tidsenhet"
          />
          <Button
            variant="outline"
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
      <div className="scroller">
        <div className="gridbody">
          <div className="track header">
            <div />
            <div className="columns">
              {cols.map((c, j) => (
                <button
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
            <div className="track" key={i}>
              <button
                type="button"
                className="identity"
                aria-label={"Ändra uppgifter för " + a.name}
                title={"Ändra uppgifter för " + a.name}
                onClick={() => openPerson(i)}
              >
                {p.example && i < 2 ? (
                  <Face i={i} />
                ) : (
                  <Avatar className="face personal" aria-hidden="true">
                    <AvatarFallback>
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
                <strong>{a.name}</strong>
              </button>
              <div className="lane">
                <div className="columns">
                  {cols.map((c, j) => (
                    <button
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
                      <button
                        key={b.from}
                        data-kind={b.kind}
                        className="blockbar"
                        style={{ left: pos(b.from) + "%", width: width + "%" }}
                        title={title}
                        aria-label={title}
                        onClick={(e) => {
                          const rect =
                            e.currentTarget.parentElement!.getBoundingClientRect();
                          const j = e.detail
                            ? Math.min(
                                count - 1,
                                Math.max(
                                  0,
                                  Math.floor(
                                    ((e.clientX - rect.x) * count) / rect.width,
                                  ),
                                ),
                              )
                            : Math.floor((pos(b.from) * count) / 100);
                          selectPeriod(b, original, j);
                        }}
                      >
                        <span>
                          {b.locked ? <LockKeyhole /> : <Icon />}
                          {width > (small ? 45 : 13) && label}
                          {width > (small ? 95 : 23) && b.part === 1 && (
                            <small>100 %</small>
                          )}
                        </span>
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="legend">
        {active.map((k) => (
          <span key={k}>
            <i data-kind={k} />
            {k === "leave"
              ? "Föräldraledighet"
              : k === "birth"
                ? "10-dagar vid födsel"
                : kinds[k]}
          </span>
        ))}
      </div>
    </section>
  );
}
