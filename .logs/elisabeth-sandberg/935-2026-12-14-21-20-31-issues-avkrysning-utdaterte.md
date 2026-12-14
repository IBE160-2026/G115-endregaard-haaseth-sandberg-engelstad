# Avkrysning av utdaterte punkter i issues.md

## 2026-12-14 kl. 21:20 — Elisabeth-himolde

### Oppgave
Krysse av åpne punkter i gruppas `issues.md`-filer som allerede er løst på `main`, rette modellnavnet fra Haiku til Sonnet i dokumentene som beskriver dagens løsning, og samle alt i én PR. Fortsetter oversikten og grenryddingen fra [936-…-pr-270-konflikt-og-grenrydding](936-2026-12-14-21-14-52-pr-270-konflikt-og-grenrydding.md), som ligger i PR #270.

### Plan
- Gikk gjennom de åpne punktene i alle fire listene og sjekket hvert punkt mot `main` og PR-statusen på GitHub.
- Krysset bare av punkter der løsningen kunne vises, med dato og en kort begrunnelse. Ingen linjer er slettet.

### Resultat
- `oskar-lia/issues.md`, fire punkter:
  - `.claude/worktrees/` står i `.gitignore`, og PR #243 er flettet.
  - PR #243, #244 og #253 er flettet.
  - 502 på regnespørsmålene 22 og 23 er rettet i PR #259 (32 av 32 svar).
  - Testradene for FR-17 og dialogfokus står i `manual-test-plan.md`.
- `trond-engelstad/issues.md`: konfliktpunktet om PR #264 og #253 er avkrysset, fordi begge er flettet.
- `hedda-endregaard/issues.md`: punktet om å diskutere Safari-rettingen er avkrysset, fordi gruppa valgte å dokumentere den som kjent avvik (PR #269). Selve feilen står fortsatt åpen som rad 2 og 5.
- Modellnavnet er rettet fra `claude-haiku-5-5` til `claude-sonnet-5-5` med «`claude-haiku-5-5` until 2026-12-13», som i koden (`api/_lib/adviser.js`). Det gjelder `G115_FinalPrompt.md`, AD-13 i `ARCHITECTURE-SPINE.md`, AD-13-sammendraget i `epics.md`, `epic-3-context.md` og `epic-6-context.md`. Historiske tekster er ikke endret: revisjonsnotater, memlog, gamle akseptansekriterier, dilemmaer og deferred-funn.

### Åpne punkter
Ingen nye.
