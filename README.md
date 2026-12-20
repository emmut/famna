# Famna

En svensk föräldraledighetsplanerare. Öppna **Ny plan**, ange namn och välj en eller två vårdnadshavare. Lägg till fler vuxna med **Lägg till person**. Varje person får en egen tidslinje och du väljer vilka som delar ekonomi. Klicka på namnet i tidslinjen för att ändra namn, lön och arbetsvillkor. **Duplicera** behåller alla uppgifter och perioder.

Under **Grunduppgifter → Dagar** kan du fördela barnets 480 dagar. Fler deltagare börjar med noll dagar. Ange överföringar per givare och ersättningsnivå. Överlåtelse till andra närstående gäller från juli 2024, totalt högst 45 dagar per vårdnadshavare vid gemensam vårdnad och 90 vid ensam vårdnad. Bekräfta behörighet och genomför överföringen hos Försäkringskassan. Optimeringen provar även turer för mottagare i slutet av planperioden. Lås egna perioder för andra upplägg.

Ändringar sparas under `famna.plans.v1` i webbläsarens localStorage. Rensa webbplatsdata för att ta bort alla lokala uppgifter. Export innehåller känsliga uppgifter i klartext.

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

Webbläsartesterna förutsätter en körande utvecklingsserver och Chromium på /usr/bin/chromium. Ange annars sökvägen med CHROMIUM. Appen använder inga serverfunktioner. Försäkringskassan öppnas i en ny flik utan att skicka med era uppgifter.

## Cloudflare Workers

Famna är en ren statisk SPA och använder [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) utan serverskript. TanStack Start körs i SPA-läge med `spa.enabled` i `vite.config.ts`. Shellen skrivs direkt till `dist/client/index.html` via `spa.prerender.outputPath: "/index"`, så inget efterbyggnadssteg behövs. `wrangler.jsonc` publicerar `dist/client` och skickar okända sökvägar till `index.html` med `not_found_handling: "single-page-application"`, vilket låter TanStack Router hantera adressen. `public/_headers` ger hasherande tillgångar lång cache.

### Koppla GitHub till Workers Builds

1. Öppna **Workers & Pages** i [Cloudflare](https://dash.cloudflare.com/). Välj att skapa en Worker från ett GitHub-repo och ge Cloudflare tillgång till `emmut/famna`.
2. Använd inställningarna nedan. Namnet ska matcha `wrangler.jsonc`. Låt Cloudflare installera beroendena från låsfilen.
3. Starta den första publiceringen. Kontrollera att appen laddas på adressen under `workers.dev` och att en omladdning behåller ett sparat scenario. Låt automatiska produktionsbyggen vara aktiva för `main`.

| Inställning | Värde |
| --- | --- |
| Worker-namn | `famna` |
| Produktionsgren | `main` |
| Rotkatalog | Repots rot |
| Build command | `pnpm run build` |
| Deploy command | `pnpm exec wrangler deploy` |
| Byggvariabel `NODE_VERSION` | `24.22.3` |
| Byggvariabel `PNPM_VERSION` | `11.25.0` |

[Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) sköter publiceringen efter varje push till produktionsgrenen. GitHub Actions och egna API-nycklar i repot behövs inte. Välj eventuell egen domän under **Settings → Domains & Routes**. Varje domän har separat localStorage. Planer på förhandsvisningsadressen följer därför inte med till en ny domän.

### Testa lokalt

`pnpm dev` startar utvecklingsservern på http://localhost:3000. Kör `pnpm preview` för att bygga appen och starta Wrangler lokalt på http://localhost:8787 med samma statiska routning som i produktion. Avsluta med Ctrl+C. Kör `pnpm run deploy --dry-run` för att kontrollera publiceringspaketet utan att ladda upp det.

Kör `pnpm run cf:types` när du ändrar `wrangler.jsonc` eller uppgraderar Wrangler. Kommandot genererar `worker-configuration.d.ts` lokalt. Typerna hålls utanför webbklientens TypeScript-konfiguration tills en Worker med egen serverkod behövs.

### Publicera manuellt

För manuell publicering från din dator, logga in på rätt Cloudflare-konto och kör följande i repots rot.

```sh
pnpm exec wrangler login
pnpm run deploy
```

Använd `pnpm run deploy` eftersom `pnpm deploy` är ett separat inbyggt kommando i pnpm. Skriptet bygger appen och publicerar sedan `dist/client` med Wrangler. Workers Builds kör byggsteget separat och anropar därför Wrangler direkt.

## Modell och kontroll

- `src/domain/model.ts` beskriver scheman, perioder och hur delperioder ersätter varandra. Alla datumgränser i planperioder är inkluderande. Arbete fyller luckor.
- `dates.ts` hanterar kalenderdagar i UTC och svenska röda dagar. Midsommar-, jul- och nyårsafton är inte röda per automatik.
- `rules.ts` väljer regelversion efter uttagsdatum från 2024 och grupperar ogiltiga uttag, risker och tips. Varje meddelande visar det första berörda datumet. Läs källan innan ansökan.
- `calculate.ts` beräknar kalenderdagar först och summerar sedan budgetmånader. Lön och utgifter räknas för hela berörda månader. Prognosen avser intjänandet och kan avvika från utbetalningsmånaden. Ekonomivyn visar formler och personernas andelar. JSON-exporten innehåller indata, regelversioner och resultat.
- `optimize.ts` jämför ett begränsat urval av bytestidpunkter och uttagstakter inom samma planperiod. Lås i tidslinjen används även i sökningen. Modellen provar överföringar och lägstanivå för att täcka underskott. Den filtrerar på budget, omsorg, ogiltiga uttag och valda begränsningar. Mål normaliseras över de kvarvarande förslagen. Högst sex visas. Det finns ingen garanti för globalt optimum eller rätt till ersättning.
- `tests/engine.test.ts` innehåller reproducerbara gränsfall. `tests/agent.mjs` provar UI SDK och `tests/smoke.mjs` testar huvudflödet med Playwright.

## Avgränsningar och källor

Personliga belopp är uppskattade. Ingen integration läser myndighetsbeslut eller tolkar kollektivavtal automatiskt. Välj den som föder barnet under Familj. Äldre sparade planer behåller sin tidigare ordning med den första personen som födande. Ett barn planeras i taget. Övriga barn påverkar bidraget. Modellen inkluderar inte flerbarnsfödsel, ändrad vårdnad under perioden eller internationella försäkringsfall. Kontrollera särskilt skift, korta ledighetsperioder, semesterintjäning, SGI vid del av vecka och kvarvarande individkvoter efter fyra år. Samtidiga deluttag antas avse samma tid. Löneavtal, semesterdagar och schema anges för hela planperioden. Extra semesterdagar vid nytt intjänandeår läggs inte till automatiskt.

Skatt är en justerbar procentmodell på lön respektive ersättning, utan individuella skattetabeller, statlig skatt eller fullständig avdragsberäkning. Underlag för 290 kommuner är SCB:s total för 2027 och förändring från 2026. Före 2026 används 2026 års skattesats och efter 2027 den senaste satsen. Nivåer från 2027 visas som prognoser. Från 2028 är prisbasbeloppet en redigerbar prognos. Uppgifter och länkar kontrollerades den 20 december 2026. Kontrollera alltid senare beslut och gällande regler.

- [Försäkringskassan om överföringar](https://www.forsakringskassan.se/privatperson/familj-och-barn/foraldrapenning/fora-over-eller-ta-tillbaka-dagar-med-foraldrapenning)
- [Försäkringskassan om föräldrapenning](https://www.forsakringskassan.se/privatperson/familj-och-barn/foraldrapenning)
- [Försäkringskassans jämförelseverktyg](https://www.forsakringskassan.se/privatperson/familj-och-barn/rakna-pa-foraldrapenning)
- [SGI](https://www.forsakringskassan.se/privatperson/sjukpenninggrundande-inkomst-sgi)
- [Dubbeldagar](https://www.forsakringskassan.se/privatperson/familj-och-barn/foraldrapenning/foraldralediga-tillsammans-dubbeldagar)
- [10-dagar](https://www.forsakringskassan.se/privatperson/familj-och-barn/10-dagar-efter-fodsel-eller-adoption)
- [Föräldraledighetslagen](https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/foraldraledighetslag-1995584_sfs-1995-584/)
- [Semesterlagen](https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/semesterlag-1977480_sfs-1977-480/)
- [SCB:s kommunalskatter](https://www.scb.se/hitta-statistik/statistik-efter-amne/offentlig-ekonomi/finanser-for-den-kommunala-sektorn/kommunalskatterna/pong/tabell-och-diagram/totala-kommunala-skattesatser-2027-kommunvis/)
- [SCB:s beräkning av 2027 års prisbasbelopp](https://www.scb.se/hitta-statistik/statistik-efter-amne/priser-och-ekonomiska-tendenser/priser/konsumentprisindex-kpi/pong/statistiknyhet/prisbasbeloppet-for-ar-2027/)
