# PR 270: konflikt og grenrydding

## 2026-12-14 kl. 21:14 — Elisabeth-himolde

### Oppgave
Hente siste endringer, få en oversikt over hva som gjenstår før innleveringen 15.12, løse flettekonflikten i PR #270 (Tronds ekstern test, runde 5) og rydde grener på GitHub der det går. Loggen ligger i samme PR.

### Plan
- `git pull` og `git pull origin main` i `fix/final-code-points`: begge var allerede oppdatert.
- Oversikt fra alle fire `issues.md`, sprint-status og åpne PR-er (gitt i chat).
- PR #270: flett `origin/main` inn i `docs/ekstern-test-2026-12-14` og løs konflikten.
- Grener: slett bare de som er helt flettet inn i `main` og ikke har en åpen PR. Forrige grenrydding: [939-…-grenrydding](939-2026-12-14-18-32-27-grenrydding.md).

### Resultat
- PR #270: konflikten var bare i `FraTomtTilTak/G115_Changelog.md`. Begge oppføringene øverst er beholdt: «An independent tester (round 5)» og «Known gap: screen reader announcements in Safari». Flettecommiten er `9427bff`, og den er pushet. GitHub viser nå PR-en som MERGEABLE.
- Slettet på GitHub (alle helt flettet inn i `main`): `docs/issues-avkrysning-oskar`, `docs/retest-r3-f13-f15`, `docs/safari-kjent-avvik` og `fix/final-code-points`.
- Slettet lokalt: `docs/safari-kjent-avvik`, `fix/final-code-points` og `logg/pr-264-konflikt`. `docs/utdatert-tekst` og `fiks/oppdrag-forberedt-svar-maal` står i egne worktrees og er ikke slettet.
- Ikke slettet, fordi grenene har commits som ikke er i `main`:
  - Oskar: `chore/a9-deferred-og-issues` (PR #167 er flettet, men grenen har senere logg- og chore-commits) og `feat/1-13-risks-reserve-targets-bands` (PR #27 er flettet, men grenen har en senere logg-commit).
  - Trond, uten PR: `chore/sprint-status-3-9-done`, `docs/a5-landing-test-and-notes`, `docs/r1-correct-course` (wip, endringsforslag for R1) og `feat/remove-ramme-switch` (33 filer).

### Åpne punkter
- Seks grener på GitHub har arbeid som ikke er flettet inn i `main` (se Resultat). Oskar og Trond avgjør om de skal flettes eller slettes.
