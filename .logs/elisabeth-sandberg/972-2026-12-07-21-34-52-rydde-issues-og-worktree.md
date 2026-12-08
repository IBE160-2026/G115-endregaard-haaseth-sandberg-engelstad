# Rydde issues.md og worktree

## 2026-12-07 kl. 21:34 — Elisabeth-himolde

### Oppgave
Rydde utdaterte punkter i `issues.md` og slette worktreen `G115-story-1-1`.

### Plan
- Sjekke hvert punkt mot sprintstatus, `deferred-work.md`, koden og PR-ene før det lukkes; lukke med `[x]` og begrunnelse, ikke slette.
- Sjekke worktreen for ulagret arbeid, upushede commits og at branchen er flettet før sletting.

### Resultat
- Worktreen `../G115-story-1-1` (`story/1-1-rule-gap-milestones`) slettet med `git worktree remove`: den var ren, uten upushede commits, og branchen er flettet til `main` (PR #7). Den lokale branchen er beholdt.
- Lukket i `issues.md`: worktreen (1.1), dobbeltpunktet om refleksjonsinnspill (fra 2026-12-02), koble rådgivervinduet (løst i 3.9), varsler i godkjenningsdialogen (3.3 del 2, PR #54), `biome.exe` lokalt (Biome kjører nå), pushe 2.10 (`done`), `reserveShare` fra motoren (løst i epic 3-retroen) og live-runden for 3.9 (erstattet av B7-punktene).
- Oppdatert: 3.8-radene (`vercel dev`-sjekken gjort 2026-12-07; radene 1–3 og 6 gjenstår).
- Etter ryddingen: 31 åpne og 47 lukkede punkter.

### Åpne punkter
Ingen nye.
