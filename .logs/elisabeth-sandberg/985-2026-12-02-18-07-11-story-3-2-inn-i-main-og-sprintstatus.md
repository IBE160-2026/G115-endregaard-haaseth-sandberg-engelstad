# Story 3.2 inn i main og sprintstatus

## 2026-12-02 kl. 18:07 — Elisabeth-himolde

### Oppgave
Holde `main` oppdatert, finne ut hvorfor PR #37 (story 3.2) ikke kom inn med `git pull`, og rette sprintstatusen. Samtidig skulle retro-punkt A4 (story 3.7) løses.

### Plan
- Bytte til `main`, pulle og slette lokale brancher som allerede er merget.
- PR #37 hadde base `feat/3-1-suggestion-rules`, som allerede var merget (#36). Derfor ble det laget en ny PR fra den branchen mot `main`.
- Sjekke PR #14 mot de reviderte kriteriene for story 3.7 i `planlegging/epics.md`, og sette sprintstatusen på en egen branch.

### Resultat
- Lokalt `main` er spolt fram til `ac200c4`. Ti merget lokale brancher er slettet, mens remote-branchene står urørt.
- PR #38 (story 3.2 inn i `main`) er opprettet og merget.
- PR #39 (`chore/sprint-status-3-1-3-2-3-7`): `sprint-status.yaml` setter 3-1, 3-2 og 3-7 til `done` og A4 til `done`. Ny fil `implementering/spec-3-7-adviser-server-function.md` er et notat som viser hvor hvert kriterium er dekket i koden fra PR #14. PR-en venter på merge.
- Punktet fra 2026-11-29 om status for 3-7 er lukket i `issues.md`.

### Åpne punkter
- PR #39 må merges.
- Refleksjonsinnspillet ditt i `refleksjon-prd.md` er ikke lagt inn ennå (Bårds PRD-tilbakemelding §7).
