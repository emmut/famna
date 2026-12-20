import type { Source } from "./rules";

type GlossaryEntry = {
  term: string;
  description: string;
  source: Source;
  aliases?: string[];
};

const entries: GlossaryEntry[] = [
  {
    term: "10-dagar",
    description:
      "Tillfällig föräldrapenning i samband med födsel eller adoption, oftast för den förälder som inte föder barnet. Dagarna tas från ett eget saldo.",
    source: "10-dagar",
    aliases: ["Tio dagar", "Tillfällig föräldrapenning vid födsel"],
  },
  {
    term: "240-dagarsvillkoret",
    description:
      "För att få inkomstbaserad ersättning under barnets första 180 uttagna dagar behöver du normalt ha haft rätt till sjukpenning över lägstanivån i 240 dagar i följd före beräknad förlossning.",
    source: "Försäkringskassan",
    aliases: ["Kvalificering", "240 dagar"],
  },
  {
    term: "Anmälan om föräldraledighet",
    description:
      "När du meddelar arbetsgivaren att du vill vara föräldraledig och hur länge. För vanlig föräldraledighet är huvudregeln minst två månader i förväg.",
    source: "Föräldraledighetslagen",
    aliases: ["Anmälan till jobbet"],
  },
  {
    term: "Anslutningskrav",
    description:
      "För att få föräldrapenning på en dag du normalt är ledig behöver du i regel ta ut minst samma omfattning en dag direkt före eller efter den arbetsfria perioden.",
    source: "Försäkringskassan",
    aliases: ["Arbetsfri dag", "Uttag på arbetsfri dag"],
  },
  {
    term: "Arbetsschema",
    description:
      "Visar vilka dagar och timmar du normalt arbetar. I Famna kan schemat upprepas i en cykel för att exempelvis följa skiftgång.",
    source: "Försäkringskassan",
    aliases: ["Schemalagda arbetsdagar", "Skiftgång", "Cykellängd"],
  },
  {
    term: "Barnbidrag",
    description:
      "Ett skattefritt bidrag som Försäkringskassan vanligtvis betalar ut automatiskt till vårdnadshavare. För nyfödda börjar utbetalningen normalt månaden efter födseln.",
    source: "Barnbidrag",
    aliases: ["Bidrag per barn"],
  },
  {
    term: "Betald semester",
    description:
      "Semesterdagar då du har rätt till semesterlön. Antalet betalda dagar beror bland annat på hur många dagar du har tjänat in.",
    source: "Semesterlagen",
    aliases: ["Betalda dagar i planen", "Semesterdagar"],
  },
  {
    term: "Bruttolön",
    description:
      "Lön före skatt. Fältet Heltidslön i Famna avser bruttolönen för en heltidstjänst.",
    source: "Skatteverket",
    aliases: ["Heltidslön", "Lön före skatt"],
  },
  {
    term: "Deluttag",
    description:
      "Uttag av en del av en föräldrapenningdag. Ersättning kan tas ut för en hel, tre fjärdedels, halv, fjärdedels eller åttondels dag.",
    source: "Försäkringskassan",
    aliases: ["Uttagsnivå", "Omfattning", "Halv dag"],
  },
  {
    term: "Dubbeldagar",
    description:
      "Dagar då två personer tar ut föräldrapenning samtidigt för samma barn. En dubbel hel dag använder en föräldrapenningdag per person.",
    source: "Dubbeldagar",
    aliases: ["Samtidiga uttag"],
  },
  {
    term: "Fyraårsgränsen",
    description:
      "Från barnets fyraårsdag får ni normalt ha sammanlagt högst 96 föräldrapenningdagar kvar att använda för ett barn.",
    source: "Försäkringskassan",
    aliases: ["Fyraårsdagen", "96 dagar", "Gemensamt tak", "Gemensamt saldo"],
  },
  {
    term: "Flerbarnstillägg",
    description:
      "Ett tillägg från Försäkringskassan när två eller fler barn räknas med för barnbidrag, förlängt barnbidrag eller vissa studiebidrag.",
    source: "Barnbidrag",
  },
  {
    term: "Förskolekö",
    description:
      "Kön till en förskoleplats. Famna använder antalet månader du anger för att räkna bakåt till ett planerat ansökningsdatum. Din kommun har information om hur du ansöker.",
    source: "Skollagen",
    aliases: ["Förskoleplats", "Ansökan om förskola", "Förskolestart"],
  },
  {
    term: "Föräldraledighet",
    description:
      "Ledighet från arbetet för att ta hand om ett barn. Rätten till hel eller delvis ledighet beror bland annat på barnets ålder och om du tar ut föräldrapenning.",
    source: "Föräldraledighetslagen",
    aliases: ["Föräldraledig"],
  },
  {
    term: "Föräldralön",
    description:
      "Extra ersättning vid föräldraledighet som kan komplettera föräldrapenningen. Villkoren och beloppet beror på ditt kollektivavtal eller anställningsavtal.",
    source: "Unionen, föräldralön",
    aliases: ["Föräldrapenningtillägg", "Föräldratillägg"],
  },
  {
    term: "Föräldrapenning",
    description:
      "Pengar från Försäkringskassan när du avstår från exempelvis arbete för att ta hand om ditt barn. Ersättningen kan betalas ut på sjukpenningnivå, grundnivå eller lägstanivå.",
    source: "Försäkringskassan",
    aliases: ["Föräldrapenningdagar", "Ersättning för ledig tid"],
  },
  {
    term: "Föräldraskapsbekräftelse",
    description:
      "Ett sätt att fastställa föräldraskapet när det behöver bekräftas. Om villkoren är uppfyllda kan ni använda Skatteverkets e-tjänst inom 14 dagar efter födseln.",
    source: "Skatteverket",
    aliases: ["Bekräfta föräldraskap", "Bekräfta faderskap"],
  },
  {
    term: "Grundnivå",
    description:
      "Ett fast belopp som kan betalas för dagar som annars ger inkomstbaserad föräldrapenning, exempelvis om du har låg eller ingen SGI.",
    source: "Försäkringskassan",
  },
  {
    term: "Hushållsbudget",
    description:
      "En översikt över inkomster och utgifter. I Famna räknas bara de personer du valt under Hushållets ekonomi in i hushållets totalsumma.",
    source: "Konsumentverkets Budgetkalkyl",
    aliases: ["Hushållets ekonomi", "Månadskalkyl", "Månadens resultat"],
  },
  {
    term: "Inkomstbortfall",
    description:
      "Skillnaden mellan vad du skulle få efter skatt vid ordinarie arbete och vad du beräknas få efter skatt med den planerade ledigheten.",
    source: "Räkna på föräldrapenning",
    aliases: ["Bortfall mot ordinarie arbete", "Bortfall netto"],
  },
  {
    term: "Inskolning",
    description:
      "När ett barn stegvis börjar i förskolan. Du kan ta ut föräldrapenning vid inskolning om du avstår från arbete och uppfyller villkoren.",
    source: "Försäkringskassan",
  },
  {
    term: "Kalenderdagar",
    description:
      "Alla dagar i perioden, inklusive helger och andra arbetsfria dagar. I Famna kan kalenderdagar användas för att uppskatta löneavdrag.",
    source: "Föräldraledighetslagen",
  },
  {
    term: "Kollektivavtal",
    description:
      "Ett avtal mellan arbetsgivarsidan och en facklig organisation. Det kan innehålla villkor om exempelvis föräldralön och semestertillägg.",
    source: "Medbestämmandelagen",
  },
  {
    term: "Kommunalskatt",
    description:
      "Skatt till kommunen och regionen. Famna använder SCB:s skattesats för vald kommun som utgångspunkt för sin uppskattning.",
    source: "SCB, skattesatser",
    aliases: ["Skattejustering", "Kommunal skattesats"],
  },
  {
    term: "Ledighetsperiod",
    description:
      "En sammanhängande period av föräldraledighet. Som huvudregel får ledigheten delas upp i högst tre perioder per kalenderår.",
    source: "Föräldraledighetslagen",
    aliases: ["Tre perioder", "Planperiod"],
  },
  {
    term: "Lägstanivå",
    description:
      "Föräldrapenning med ett fast belopp. För ett barn kan de 90 dagarna på lägstanivå normalt användas när ni har tagit ut 180 dagar på sjukpenning- eller grundnivå.",
    source: "Försäkringskassan",
    aliases: ["Lägstanivådagar"],
  },
  {
    term: "Löneavdrag",
    description:
      "Den del av den ordinarie lönen som dras av vid frånvaro. Hur avdraget beräknas beror på villkoren på din arbetsplats.",
    source: "Medbestämmandelagen",
  },
  {
    term: "Nettoinkomst",
    description:
      "Inkomst efter skatt. Uppskattat netto för hushållet i Famna kan också innehålla skattefria bidrag som barnbidrag.",
    source: "Skatteverket",
    aliases: ["Nettolön", "Uppskattat netto", "Lägsta netto", "Netto totalt"],
  },
  {
    term: "Obetald ledighet",
    description:
      "Ledig tid utan lön eller föräldrapenning i planen. Rätten att vara ledig utan ersättning beror bland annat på barnets ålder och hur stor del av arbetstiden du vill vara ledig.",
    source: "Föräldraledighetslagen",
    aliases: ["Utan ersättning", "18 månader", "25 procent"],
  },
  {
    term: "Prisbasbelopp",
    description:
      "Ett belopp som justeras varje år utifrån prisutvecklingen. Det används bland annat för att beräkna taket för föräldrapenning.",
    source: "SCB, prisbasbelopp",
    aliases: ["PBB"],
  },
  {
    term: "Reserverade dagar",
    description:
      "Föräldrapenningdagar som är knutna till en förälder och inte kan överföras. Vid gemensam vårdnad är normalt 90 dagar per förälder reserverade.",
    source: "Överföring av dagar",
    aliases: ["Reserverade sjukpenningdagar", "Öronmärkta dagar"],
  },
  {
    term: "Röda dagar",
    description:
      "Söndagar och andra allmänna helgdagar. I Famna styr ditt arbetsschema och valet att arbeta även röda dagar om de räknas som arbetsdagar.",
    source: "Lagen om allmänna helgdagar",
    aliases: ["Helgdagar"],
  },
  {
    term: "Semesterlön",
    description:
      "Den lön du får under betald semester. Beroende på hur den beräknas kan den bestå av ordinarie lön och ett semestertillägg.",
    source: "Semesterlagen",
  },
  {
    term: "Semesterlönegrundande frånvaro",
    description:
      "Frånvaro som ändå räknas när du tjänar in betald semester. Viss föräldraledighet kan räknas med upp till en gräns.",
    source: "Semesterlagen",
    aliases: ["Semestergrundande frånvaro", "Semesterintjäning"],
  },
  {
    term: "Semestertillägg",
    description:
      "Ett extra belopp utöver den vanliga lönen när semesterlönen beräknas enligt sammalöneregeln. Kollektivavtal kan ge andra villkor.",
    source: "Semesterlagen",
    aliases: ["Semestertillägg per dag"],
  },
  {
    term: "SGI (sjukpenninggrundande inkomst)",
    description:
      "Den årsinkomst från arbete som Försäkringskassan bedömer. Den ligger till grund för bland annat sjukpenning och inkomstbaserad föräldrapenning.",
    source: "SGI",
    aliases: ["Sjukpenninggrundande årsinkomst"],
  },
  {
    term: "SGI-skydd",
    description:
      "Regler som kan låta dig behålla din SGI när du är ledig eller minskar arbetstiden. Från barnets ettårsdag kan du behöva ta ut föräldrapenning som motsvarar frånvaron.",
    source: "SGI",
    aliases: ["Skydda SGI", "Ettårsdagen"],
  },
  {
    term: "SGI-tak",
    description:
      "Den högsta sjukpenninggrundande inkomst som får räknas med när en ersättning beräknas. Taket uttrycks i prisbasbelopp och kan skilja sig mellan olika ersättningar.",
    source: "SGI",
    aliases: ["Under taket", "Över taket"],
  },
  {
    term: "Sjukpenningnivå",
    description:
      "Den nivå av föräldrapenning där beloppet normalt beräknas utifrån din SGI, upp till ett tak.",
    source: "Försäkringskassan",
    aliases: ["Sjukpenningdagar", "Inkomstbaserad föräldrapenning"],
  },
  {
    term: "Skatteschablon",
    description:
      "Famnas förenklade uppskattning av skatt på lön och ersättning. Dina justeringar läggs till eller dras av i procentenheter från kommunens och regionens skattesats.",
    source: "Skatteverket",
    aliases: [
      "Uppskattad skatt",
      "Reduktion på lön",
      "Reduktion på ersättning",
    ],
  },
  {
    term: "Sparade semesterdagar",
    description:
      "Betalda semesterdagar som du har sparat från tidigare semesterår. Enligt semesterlagen får betalda dagar utöver 20 normalt sparas.",
    source: "Semesterlagen",
  },
  {
    term: "Tjänstgöringsgrad",
    description:
      "Hur stor del av heltid du normalt arbetar. Famna använder den för att räkna om heltidslönen till ordinarie lön.",
    source: "Försäkringskassan",
    aliases: ["Ordinarie tjänst", "Ordinarie lön", "Sysselsättningsgrad"],
  },
  {
    term: "Uttag av föräldrapenning",
    description:
      "De dagar eller delar av dagar du begär ersättning för hos Försäkringskassan. Uttagsdagar i Famna visar vilka veckodagar planen räknar ersättning för.",
    source: "Försäkringskassan",
    aliases: ["Uttagsdagar", "Uttagstakt", "Tidigare uttag"],
  },
  {
    term: "Vårdnadshavare",
    description:
      "Den eller de personer som har det juridiska ansvaret för barnet. Ensam eller gemensam vårdnad påverkar hur föräldrapenningdagarna fördelas.",
    source: "Försäkringskassan",
    aliases: ["Gemensam vårdnad", "Ensam vårdnad"],
  },
  {
    term: "Årsarbetstid",
    description:
      "Hur mycket du normalt arbetar under ett år, räknat i dagar eller timmar. Famna använder årsarbetsdagar för att uppskatta ersättningen för 10-dagar.",
    source: "10-dagar",
    aliases: ["Årsarbetsdagar"],
  },
  {
    term: "Åldersgräns för föräldrapenning",
    description:
      "Du kan normalt ta ut föräldrapenning till barnets tolvårsdag eller till slutet av årskurs fem, om det är senare.",
    source: "Försäkringskassan",
    aliases: ["Tolvårsdagen", "Årskurs fem", "12 år"],
  },
  {
    term: "Överföring av dagar",
    description:
      "När en vårdnadshavare för över eller överlåter föräldrapenningdagar till en annan person. Hur många dagar som kan ges bort beror på vem som tar emot dem och på vårdnaden.",
    source: "Överföring av dagar",
    aliases: ["Överför dagar", "Överlåtelse av dagar", "Närstående"],
  },
];

const collator = new Intl.Collator("sv");
const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const glossary = entries
  .toSorted((a, b) => collator.compare(a.term, b.term))
  .map((entry) => ({
    entry,
    searchable: normalize([entry.term, ...(entry.aliases ?? [])].join(" ")),
  }));

export function searchGlossary(query: string) {
  const words = normalize(query).split(" ");
  return glossary
    .filter(({ searchable }) =>
      words.every((word) => searchable.includes(word)),
    )
    .map(({ entry }) => entry);
}
