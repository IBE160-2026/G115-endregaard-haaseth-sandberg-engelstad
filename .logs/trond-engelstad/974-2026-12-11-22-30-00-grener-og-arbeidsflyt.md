# Opprydding i grener og arbeidsflytregelen

## 2026-12-11 kl. 22:30 — Trond Engelstad

### Oppgave
Trond ba om tre ting: rydde bort grener som er merget, merge `chore/branch-arbeidsflyt`, og vise to lokale stasher fra story 1.2 og `package-lock`.

### Plan
- `chore/branch-arbeidsflyt` (18. nov) ble flettet inn i en gren fra main. Konflikten i `issues.md` ble løst ved å beholde begge sider. Deretter PR og merge.
- Grener som er merget inn i main og ikke har en åpen PR, ble slettet på GitHub. Lokale grener som er merget, ble slettet med `git branch -d`.
- Det ble lett etter stasher i alle tre klonene på maskinen, også blant stasher som er slettet.

### Resultat
- PR #209 er merget (`825e2e4`). `CLAUDE.md` har nå regelen om å jobbe på en egen gren og merge via PR, med godkjenning fra et annet medlem. Trond besluttet å merge uten å vente på godkjenning.
- 136 grener er slettet på GitHub:
  - de 134 som ble talt opp
  - `chore/branch-arbeidsflyt` og `chore/merge-branch-arbeidsflyt`

  Ingen gren som er merget, står igjen. Grener med åpne PR-er og grener som ikke er merget, er beholdt.
- 16 lokale grener er slettet. Igjen lokalt er bare grener som ikke er merget, og `docs/refleksjon-trond-2` (PR #208).
- Stasher: ingen funnet. `git stash list` er tom i `…-engelstad-1`, `…-engelstad` og `IBE160/…-sandberg`. Blant stasher som er slettet, fant jeg bare én midlertidig stash fra testrunden i kveld.

### Åpne punkter
- De to stashene (story 1.2 og `package-lock`) er ikke funnet. Trond sjekker hvor han ser dem, for eksempel i hvilken mappe han har åpen i VS Code, eller om de ligger på en annen maskin.
