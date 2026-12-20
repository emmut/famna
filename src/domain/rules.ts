import { plus, shift, weekday, monday } from "./dates";
import { birth, hours, fraction, type Plan, type Block } from "./model";
const fk = "https://www.forsakringskassan.se/privatperson/",
  family = fk + "familj-och-barn/",
  law =
    "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/";
export const sources = {
  Försäkringskassan: family + "foraldrapenning",
  "Räkna på föräldrapenning": family + "rakna-pa-foraldrapenning",
  SGI: fk + "sjukpenninggrundande-inkomst-sgi",
  Dubbeldagar:
    family + "foraldrapenning/foraldralediga-tillsammans-dubbeldagar",
  "10-dagar": family + "10-dagar-efter-fodsel-eller-adoption",
  Barnbidrag: family + "barnbidrag-och-flerbarnstillagg",
  Föräldraledighetslagen: law + "foraldraledighetslag-1995584_sfs-1995-584/",
  Semesterlagen: law + "semesterlag-1977480_sfs-1977-480/",
  Socialförsäkringsbalken: law + "socialforsakringsbalk-2010110_sfs-2010-110/",
  "SCB, skattesatser": "https://www.scb.se/oe0101",
  "SCB, prisbasbelopp": "https://www.scb.se/pr0101",
  Skatteverket: "https://www.skatteverket.se/",
  Skollagen: law + "skollag-2010800_sfs-2010-800/",
};
export const versions = [
  {
    from: "2024-01-01",
    base: 57300,
    doubles: 30,
    months: 12,
    bridge: false,
    apply: 90,
  },
  {
    from: "2024-07-01",
    base: 57300,
    doubles: 60,
    months: 15,
    bridge: false,
    apply: 90,
  },
  {
    from: "2025-01-01",
    base: 58800,
    doubles: 60,
    months: 15,
    bridge: false,
    apply: 90,
  },
  {
    from: "2025-04-01",
    base: 58800,
    doubles: 60,
    months: 15,
    bridge: true,
    apply: 90,
  },
  {
    from: "2026-01-01",
    base: 59200,
    doubles: 60,
    months: 15,
    bridge: true,
    apply: 90,
  },
  {
    from: "2026-04-01",
    base: 59200,
    doubles: 60,
    months: 15,
    bridge: true,
    apply: 30,
  },
  {
    from: "2027-01-01",
    base: 59600,
    doubles: 60,
    months: 15,
    bridge: true,
    apply: 30,
  },
];
export const rule = (d: string) =>
  versions.findLast((v) => v.from <= d) ?? versions[0];
export const base = (p: Plan, d: string) =>
  d >= "2028" ? p.forecast : rule(d).base;
export type Entry = { b: Block; h: number; fp: number; ten: number };
export type Day = { d: string; entries: Entry[] };
export type Source = keyof typeof sources;
export type Issue = {
  severity: "Ogiltig" | "Risk" | "Tips";
  d: string;
  title: string;
  action: string;
  source: Source;
};
export function check(p: Plan, days: Day[]) {
  const warnings: Issue[] = [];
  function add(
    severity: Issue["severity"],
    d: string,
    title: string,
    action: string,
    source: Source = "Försäkringskassan",
  ) {
    if (!warnings.some((w) => w.title === title))
      warnings.push({ severity, d, title, action, source });
  }
  const dob = birth(p),
    first = shift(dob, 12),
    eighteen = shift(dob, 18),
    four = shift(dob, 48),
    twelve = shift(dob, 144);
  let high = p.parents.map((a) => a.usedHigh),
    low = p.parents.map((a) => a.usedLow),
    doubles = p.priorDouble,
    ten = p.priorBirth;
  const highQuota = [195 + p.transfer, 195 - p.transfer],
    lowQuota = [45 + p.lowTransfer, 45 - p.lowTransfer];
  const doubHigh = [0, 0],
    vac = [0, 0],
    absence = p.parents.map((a) => a.priorAbsence),
    periods = [new Map<string, number>(), new Map<string, number>()];
  const weeks = [
    new Map<string, { paid: number; required: number; count: number }>(),
    new Map<string, { paid: number; required: number; count: number }>(),
  ];
  let expired = 0;
  if (p.start < "2024")
    add(
      "Risk",
      p.start,
      "Äldre regler saknas",
      "Välj en plan från 2024 eller kontrollera historiska belopp separat.",
    );
  if (p.until >= "2027")
    add(
      "Tips",
      p.until,
      "Framtida belopp är prognoser",
      "Kontrollera prisbasbelopp och skattesatser igen inför varje nytt år.",
      "SCB, prisbasbelopp",
    );
  if (Math.abs(p.transfer) > 105 || Math.abs(p.lowTransfer) > 45)
    add(
      "Ogiltig",
      p.start,
      "För stor överföring",
      "Låt varje förälder behålla minst 90 dagar på sjukpenningnivå.",
    );
  if (p.gradeEnd && p.gradeEnd < twelve && p.gradeEnd < dob)
    add(
      "Risk",
      dob,
      "Ogiltigt skolår",
      "Kontrollera datumet när barnet går ut femte klass.",
    );
  if (ten > 10 || doubles > 60)
    add(
      "Ogiltig",
      p.start,
      "För många tidigare specialdagar",
      "Kontrollera tidigare uttag på Mina sidor.",
    );
  if (p.parents.some((_, i) => high[i] > highQuota[i] || low[i] > lowQuota[i]))
    add(
      "Ogiltig",
      p.start,
      "Tidigare uttag överstiger saldot",
      "Justera fördelningen eller tidigare uttag.",
    );
  let capped = false;
  for (const [idx, { d, entries }] of days.entries()) {
    const v = rule(d);
    const totalHigh = high[0] + high[1];
    if (!capped && d >= four) {
      capped = true;
      expired = Math.max(0, 480 - totalHigh - low[0] - low[1] - 96);
      if (expired)
        add(
          "Risk",
          d,
          expired + " dagar kan gå förlorade vid fyra år",
          "Planera fler uttag före fyraårsdagen. Kontrollera fördelningen av de 96 sparade dagarna på Mina sidor.",
        );
    }
    const both = entries.every((e) => e.fp > 0);
    if (both || entries.some((e) => e.b.kind === "double" && e.fp)) {
      if (
        !entries.every((e) => e.b.kind === "double") ||
        entries[0].fp !== entries[1].fp
      )
        add(
          "Ogiltig",
          d,
          "Samtidiga uttag utan matchande dubbeldagar",
          "Välj dubbeldagar med samma omfattning för båda.",
          "Dubbeldagar",
        );
      doubles += Math.max(...entries.map((e) => e.fp));
      if (d >= shift(dob, v.months) || d < dob || doubles > v.doubles)
        add(
          "Ogiltig",
          d,
          "Gränsen för dubbeldagar överskrids",
          `Använd högst ${v.doubles} dagar före ${v.months} månaders ålder.`,
          "Dubbeldagar",
        );
    }
    for (const [i, { b, h, fp, ten: t }] of entries.entries()) {
      const a = p.parents[i],
        label = a.name + " · ",
        red = (title: string, action: string, source?: Source) =>
          add("Ogiltig", d, label + title, action, source);
      const leave = fraction(b);
      if (b.kind === "vacation" && h && ++vac[i] > a.vacation + a.saved)
        red(
          "Semesterdagar saknas",
          "Korta semestern eller uppdatera antalet tillgängliga dagar.",
          "Semesterlagen",
        );
      if (t) {
        ten += t;
        if (i === 0 || d < dob || d > plus(p.home || dob, 60) || ten > 10)
          red(
            "Fel uttag av 10-dagar",
            "Planera högst tio arbetsdagar för den andra föräldern från födseln till 60 dagar efter hemkomsten.",
            "10-dagar",
          );
      }
      if (fp) {
        if (d < dob && (i === 1 || d < plus(p.due, -60)))
          red(
            "För tidigt uttag",
            "Flytta perioden till födseln eller inom 60 dagar före beräknad födsel för den gravida.",
          );
        if (d >= twelve)
          add(
            "Risk",
            d,
            label + "Åldersgräns för uttag",
            "Kontrollera när barnet avslutar femte klass och sista möjliga uttagsdag.",
          );
        if (
          d >= (p.gradeEnd ? plus(p.gradeEnd, 1) : shift(dob, 156)) &&
          d >= twelve
        )
          red(
            "Uttag efter åldersgränsen",
            "Flytta till en tidigare period och kontrollera skolår.",
          );
        if (b.level === "low") {
          if (totalHigh < 180)
            red(
              "För tidig lägstanivå",
              "Använd först sammanlagt 180 dagar på sjukpenningnivå.",
            );
          low[i] += fp;
        } else {
          high[i] += fp;
          if (both) doubHigh[i] += fp;
          if ((!a.qualifies || a.sgi < 85000) && totalHigh < 180)
            add(
              "Tips",
              d,
              label + "240-dagarsvillkoret saknas",
              "Vi räknar med 250 kr per hel dag under barnets första 180 uttagsdagar. Kontrollera villkoret med Försäkringskassan.",
            );
        }
        if (high[i] > highQuota[i] || low[i] > lowQuota[i])
          red(
            "Dagarna räcker inte",
            "För över tillgängliga dagar, byt nivå eller minska uttaget.",
          );
        if (doubHigh[i] > highQuota[i] - 90)
          red(
            "Reserverade dagar används tillsammans",
            "Minska dubbeldagar eller ändra överföringen.",
            "Dubbeldagar",
          );
        if (!h && (v.bridge || b.level === "high")) {
          let left = idx - 1,
            right = idx + 1;
          const scheduled = (j: number) =>
            days[j]?.entries[i].h ?? hours(a, plus(d, j - idx));
          while (idx - left <= 5 && !scheduled(left)) left--;
          while (right - idx <= 5 && !scheduled(right)) right++;
          if (
            right - left - 1 < 5 &&
            ![left, right].some((j) => (days[j]?.entries[i].fp || 0) >= fp)
          )
            red(
              "Uttag på arbetsfri dag",
              "Ta ut minst samma omfattning på en arbetsdag direkt före eller efter den arbetsfria perioden, eller välj schemadagar.",
            );
        }
      }
      if (leave && b.kind !== "birth" && b.kind !== "vacation") {
        const prev = days[idx - 1]?.entries[i].b;
        const year = d.slice(0, 4);
        if (
          !prev ||
          ["birth", "vacation"].includes(prev.kind) ||
          fraction(prev) !== leave
        ) {
          const count = (periods[i].get(year) || 0) + 1;
          periods[i].set(year, count);
          if (count > 3)
            add(
              "Risk",
              d,
              label + "Fler än tre ledighetsperioder under " + year,
              "Slå ihop perioder eller få arbetsgivarens godkännande.",
              "Föräldraledighetslagen",
            );
        }
        if ((fp || (!h && b.level !== "none")) && ++absence[i] > 120)
          add(
            "Tips",
            d,
            label + "Semesterintjäningen kan minska",
            "Kontrollera intjänandet med lönekontoret. Normalt är högst 120 dagar per barn semesterlönegrundande.",
            "Semesterlagen",
          );
        if (
          d >= eighteen &&
          h &&
          fp < leave &&
          (leave > 0.25 || d >= shift(dob, 96))
        )
          add(
            "Risk",
            d,
            label + "Kontrollera rätten till ledighet",
            "Ta ut föräldrapenning för frånvaron eller avtala om ledigheten. Efter 18 månader är rätten utan ersättning normalt högst 25 % fram till åtta år eller avslutat första skolår.",
            "Föräldraledighetslagen",
          );
      }
      if (d >= first) {
        const key = monday(d),
          w = weeks[i].get(key) ?? { paid: 0, required: 0, count: 0 };
        w.count++;
        w.paid += fp;
        if (b.kind !== "vacation" && b.kind !== "birth" && weekday(d) < 5)
          w.required += leave;
        weeks[i].set(key, w);
      }
    }
    if (expired + high[0] + high[1] + low[0] + low[1] > 480)
      add(
        "Ogiltig",
        d,
        "Gemensamt saldo överskridet",
        "Minska uttaget efter fyraårsdagen.",
      );
    if (
      d >= dob &&
      d < p.school &&
      entries.every((e) => e.h && fraction(e.b) === 0)
    )
      add(
        "Risk",
        d,
        "Båda arbetar före förskolestart",
        "Planera vem som tar hand om barnet eller ordna annan omsorg.",
      );
  }
  weeks.forEach((list, i) =>
    list.forEach((w, d) => {
      if (w.paid < w.required)
        add(
          "Risk",
          d,
          p.parents[i].name + " · SGI kan sänkas",
          "Från ettårsdagen behövs normalt fem hela uttagsdagar per helledig vecka, även vid röda dagar. Fyll ut motsvarande arbetstidsminskning vid deltid. Kontrollera brutna veckor och skift.",
          "SGI",
        );
    }),
  );
  return {
    warnings,
    high,
    low,
    highQuota,
    lowQuota,
    ten,
    doubles,
    vac,
    absence,
    expired,
    left: 480 - high[0] - high[1] - low[0] - low[1] - expired,
  };
}
