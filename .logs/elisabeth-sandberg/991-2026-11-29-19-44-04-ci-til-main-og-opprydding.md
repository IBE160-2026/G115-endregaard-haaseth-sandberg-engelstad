# CI til main og opprydding

## 2026-11-29 kl. 19:44 — Elisabeth-himolde

### Oppgave
Hente siste endringer, kjøre testene etter story 1.7 (Biome) og rydde opp i det som dukket opp: lint-testene feilet lokalt, story 1.8 (CI) hadde havnet på feil gren, og sprintstatusen var utdatert.

### Plan
- `git pull` og `npm install` i `FraTomtTilTak/app`, så `npm test`.
- Finne årsaken til at lint-testene feilet, og skrive en merknad i README.
- Få story 1.8 inn i `main` uten å endre Heddas gren, og løse README-konflikten.
- Slette grener som er ferdig merget, og lage en liste over de gamle grenene.
- Rette `sprint-status.yaml`.

### Resultat
- **Tester:** 83 av 90 besto. De 7 i `src/lint.test.ts` feiler lokalt fordi Smart App Control i Windows 11 blokkerer `biome.exe` («En programkontrollpolicy har blokkert denne filen»). Det er ikke en feil i koden. Biome er en `devDependency`, så den publiserte appen påvirkes ikke.
- **PR #17** (`8b988f7`): merknad i README om Smart App Control. Merget.
- **Story 1.8 på feil gren:** PR #16 hadde `chore/1-7-linter-and-formatter` som base og ble merget dit etter at #15 alt var i `main`, så `ci.yml` manglet på `main`. Ny gren `ci/1-8-into-main` med `main` flettet inn. README-konflikten ble løst ved å beholde både CI-avsnittet og Smart App Control-merknaden. **PR #18** (merge-commit `9061f78`) ble merget. CI («Lint, test and build») besto på 22 sekunder. Alle Heddas 11 commits er med uendret.
- **Grener slettet** (alle helt med i `main`): `docs/readme-smart-app-control`, `ci/1-8-into-main`, `chore/1-7-linter-and-formatter`, `ci/1-8-continuous-integration`.
- **Greneliste:** 14 grener på GitHub er helt med i `main` og kan slettes. To av Tronds grener har arbeid som ikke er i `main`: `chore/branch-arbeidsflyt` (regel i `CLAUDE.md` om grener og PR) og `docs/refleksjon-trond` (refleksjonsinnspillet hans).
- **PR #19** (`f9e316d`): 1-5, 1-7 og 1-8 satt til `done` i `sprint-status.yaml`. Merget. Dette lukker punktet om å sette 1.5 til `done`.

### Åpne punkter
- Biome kjører ikke på denne maskinen: bestemme om Smart App Control skal slås av (kan ikke slås på igjen uten ny installasjon av Windows), ellers stole på CI for lint.
- Trond må lage PR til `main` for `chore/branch-arbeidsflyt` og `docs/refleksjon-trond`, ellers mangler refleksjonsinnspillet hans på `main`.
- Sende lista over de 14 ferdig mergede grenene til gruppa og avtale om de skal slettes.
- Admin for repoet bør slå på «Automatically delete head branches», så PR-er bygd oppå andre grener automatisk får `main` som base.
- Story 3-7 står som `backlog` i sprintstatus, selv om serverfunksjonen ble merget i PR #14. Gruppa må avgjøre om den skal settes til `done`.
