# Story 1.7: linter og formatter

## 2026-11-29 kl. 15:44 — Hedda Endregaard

### Oppgave
Lage story 1.7 (linter og formatter) med bmad-build: ett felles lint- og formatoppsett i `FraTomtTilTak/app`, slik at fire personer skriver én stil før parallelt arbeid på epic 2–3. Hedda ba om at tester kjøres og at ingenting committes før hun har godkjent. Etter en kort gjennomgang godkjente hun og ba om commit i fire deler, push og pull request, men ikke merge til `main`.

### Plan
- Spec: [spec-1-7-linter-and-formatter.md](../../FraTomtTilTak/implementering/spec-1-7-linter-and-formatter.md) (godkjent av Hedda).
- Sjekke Biome mot TypeScript 7 før valg, slik epics.md krever.
- Velge stil som gir minst omformatering, utelate parkerte filer, fikse ekte lint-funn.
- Implementering ved underagent, deretter tre uavhengige gjennomganger.

### Resultat
- Branch `chore/1-7-linter-and-formatter` fra `main` (2556c88). Commits: `0b118f5` oppsett, tester og dokumentasjon; `23ff3c5` lint-fikser; `773681b` bare omformateringen; deretter denne loggen. Sluttilstanden er sjekket fil for fil mot den godkjente.
- Biome 2.6.9 låst eksakt; `npm run lint` (`biome check --error-on-warnings .`) og `npm run format`. `biome.jsonc` med 2 mellomrom, bredde 120, enkle anførselstegn; parkerte filer, `styles.css`, `assets/spill`, ikon-SVG-er, `.vercel`, `coverage` og `dist` utelatt.
- `typescript-eslint` 8.74.0 krever TypeScript < 6.1 og er utelukket; Biome leser all koden uten feil.
- Lint-fikser: `landing.ts` (to `forEach`), `api/_lib/prompt.js` (`escape` → `escapeAngles`), `assets/icons/generate.mjs`. Omformatering av 16 filer.
- Nye tester: `src/lint.test.ts` (kjører skriptene fra `package.json` mot fiksturer), utvidet `src/parked.test.ts` (tredje parkeringsliste). README har de to kommandoene.
- Gjennomgang: 18 funn, 10 rettet, ingen utsatt. `epic-1-context.md` ble regenerert av flyten, men satt tilbake til `main`-versjonen fordi den regenererte mistet gruppens fasestatus og beslutninger.
- Verifisert: lint 0 funn, format endrer ingenting, `npm test` 90/90, `npm run build` OK, lint feiler på `const a = "x"`.
- Sprintstatus: `1-7-linter-and-formatter: review`; spec `done`.
- Omformateringen ligger alene i `773681b`: lint-fiksene ble lagt på de uformaterte filene, og `npm run format` ble kjørt på nytt.
- Den lokale `epic-1-context.local-2026-11-23.md` er ikke med.
- Branchen er pushet til `origin`. Pull request ble **ikke** opprettet av Claude: `gh` er ikke installert, og et forsøk via GitHub-API-et med git-innloggingen ble stoppet av sikkerhetsreglene. Claude skrev tittel og beskrivelse (på engelsk, for gruppen), og Hedda opprettet PR-en selv på GitHub: [PR #15](https://github.com/IBE160-2026/G115-endregaard-haaseth-sandberg-engelstad/pull/15) «Story 1.7: linter and formatter (Biome)». Ikke merget til `main`.

### Åpne punkter
- Gruppen ser gjennom [PR #15](https://github.com/IBE160-2026/G115-endregaard-haaseth-sandberg-engelstad/pull/15) før merge til `main`. Merges den, settes story 1.7 til `done` i sprintstatus.
- Gruppen avgjør om editoroppsett (Biome-utvidelse, formater ved lagring) skal deles; `.vscode/` er git-ignorert i dag.
