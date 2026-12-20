# Famna

En svensk föräldraledighetsplanerare för två anställda vårdnadshavare. Grundplanen är ett räkneexempel. Börja under **Grunduppgifter**. Fyll i datumen, välj vid behov **Börja med tom tidslinje** och kontrollera båda föräldrarnas villkor. Ändringar sparas under `famna.plans.v1` i webbläsarens localStorage. Rensa webbplatsdata för att ta bort alla lokala uppgifter. Export innehåller känsliga uppgifter i klartext.

## Utveckling

Projektet är byggt med Node 24, pnpm 11, TanStack Start i SPA-läge, React, shadcn/ui, UI SDK och Tailwind CSS.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Öppna http://localhost:3000. Kör följande i en annan terminal.

```sh
pnpm test
pnpm run check
pnpm run test:browser
pnpm build
```

Webbläsartesterna förutsätter en körande utvecklingsserver och Chromium på /usr/bin/chromium. Ange annars sökvägen med CHROMIUM. För statisk drift serveras dist/client med /_shell.html som reservsida för navigering, även på /. Appen använder inga serverfunktioner. Försäkringskassan öppnas i en ny flik utan att skicka med era uppgifter.

## Modell och kontroll

- `src/domain/model.ts` beskriver scheman, perioder och hur delperioder ersätter varandra. Alla datumgränser i planperioder är inkluderande. Arbete fyller luckor.
- `dates.ts` hanterar kalenderdagar i UTC och svenska röda dagar. Midsommar-, jul- och nyårsafton är inte röda per automatik.
- `rules.ts` väljer regelversion efter uttagsdatum från 2024 och grupperar ogiltiga uttag, risker och tips. Varje meddelande visar det första berörda datumet. Läs källan innan ansökan.
- `calculate.ts` beräknar kalenderdagar först och summerar sedan budgetmånader. Lön och utgifter räknas för hela berörda månader. Prognosen avser intjänandet och kan avvika från utbetalningsmånaden. Ekonomivyn visar formler och personernas andelar. JSON-exporten innehåller indata, regelversioner och resultat.
- `optimize.ts` jämför ett begränsat urval av bytestidpunkter och uttagstakter inom samma planperiod. Lås i tidslinjen används även i sökningen. Modellen provar överföringar och lägstanivå för att täcka underskott. Den filtrerar på budget, omsorg, ogiltiga uttag och valda begränsningar. Mål normaliseras över de kvarvarande förslagen. Högst sex visas. Det finns ingen garanti för globalt optimum eller rätt till ersättning.
- `tests/engine.test.ts` innehåller reproducerbara gränsfall. `tests/agent.mjs` provar UI SDK och `tests/smoke.mjs` testar huvudflödet med Playwright.

## Avgränsningar och källor

Personliga belopp är uppskattade. Ingen integration läser myndighetsbeslut eller tolkar kollektivavtal automatiskt. Första föräldern antas vara den födande. Ett barn planeras i taget. Övriga barn påverkar bidraget. Modellen inkluderar inte flerbarnsfödsel, ensam vårdnad, överföring till utomstående eller internationella försäkringsfall. Kontrollera särskilt skift, korta ledighetsperioder, semesterintjäning, SGI vid del av vecka och kvarvarande individkvoter efter fyra år. Samtidiga deluttag antas avse samma tid. Löneavtal, semesterdagar och schema anges för hela planperioden. Extra semesterdagar vid nytt intjänandeår läggs inte till automatiskt.

Skatt är en justerbar procentmodell på lön respektive ersättning, utan individuella skattetabeller, statlig skatt eller fullständig avdragsberäkning. Underlag för 290 kommuner är SCB:s total för 2027 och förändring från 2026. Före 2026 används 2026 års skattesats och efter 2027 den senaste satsen. Nivåer från 2027 visas som prognoser. Från 2028 är prisbasbeloppet en redigerbar prognos. Uppgifter och länkar kontrollerades den 20 december 2026. Kontrollera alltid senare beslut och gällande regler.

- [Försäkringskassan om föräldrapenning](https://www.forsakringskassan.se/privatperson/familj-och-barn/foraldrapenning)
- [Försäkringskassans jämförelseverktyg](https://www.forsakringskassan.se/privatperson/familj-och-barn/rakna-pa-foraldrapenning)
- [SGI](https://www.forsakringskassan.se/privatperson/sjukpenninggrundande-inkomst-sgi)
- [Dubbeldagar](https://www.forsakringskassan.se/privatperson/familj-och-barn/foraldrapenning/foraldralediga-tillsammans-dubbeldagar)
- [10-dagar](https://www.forsakringskassan.se/privatperson/familj-och-barn/10-dagar-efter-fodsel-eller-adoption)
- [Föräldraledighetslagen](https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/foraldraledighetslag-1995584_sfs-1995-584/)
- [Semesterlagen](https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/semesterlag-1977480_sfs-1977-480/)
- [SCB:s kommunalskatter](https://www.scb.se/hitta-statistik/statistik-efter-amne/offentlig-ekonomi/finanser-for-den-kommunala-sektorn/kommunalskatterna/pong/tabell-och-diagram/totala-kommunala-skattesatser-2027-kommunvis/)
- [SCB:s beräkning av 2027 års prisbasbelopp](https://www.scb.se/hitta-statistik/statistik-efter-amne/priser-och-ekonomiska-tendenser/priser/konsumentprisindex-kpi/pong/statistiknyhet/prisbasbeloppet-for-ar-2027/)
