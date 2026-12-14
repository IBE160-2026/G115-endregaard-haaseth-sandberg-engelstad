# Issues-avkrysning (Oskar)

## 2026-12-14 kl. 20:22 — Oskar Lia

### Oppgave
Oskar spurte om det var flere åpne punkter og ba om at jeg hentet main først, fordi mye av lista trolig var gjort. Deretter ba han meg krysse av punktene som er ferdige.

### Plan
- Hentet `origin/main` og listet `- [ ]`-punktene i alle fire `issues.md` derfra. Arbeidskopien på `docs/refleksjonsrapport-renskriv` har ukommitterte endringer i rapporten og ble ikke rørt.
- Sjekket punktene mot main: PR-status (`gh pr view`), `G115_Refleksjonsrapport.md`, `G115_Changelog.md`, `sprint-status.yaml` og `manual-test-plan.md`.
- Krysset av i et eget worktree fra `origin/main`, på grenen `docs/issues-avkrysning-oskar`.

### Resultat
Krysset av (`[x]`, med begrunnelse):
- `oskar-lia/issues.md`:
  - Tronds 7.4 og student-ID står i rapporten (PR #247).
  - «Trond merger main inn i PR #208»: #208 er lukket og erstattet av #247, som er flettet.
  - «6.6 starter etter #137»: #137 er merget og 6.6 er startet. Resten følges i PR #146.
  - Møtenotatet om 4.12 er utdatert.
- `trond-engelstad/issues.md`:
  - PR #247 er flettet.
  - Rapporten er kortet til ca. 4900 ord (PR #258).
- `elisabeth-sandberg/issues.md`: sluttdatoen i 2.4 er satt (13.12.2026).

Fikk merknaden «delvis», men står fortsatt åpne:
- SM-1-raden i testplanen sier nå «Pass R3: about 8 min». SM-2, NFR-3 og SM-4 har ingen rader.
- Endringsloggen har F7/F9 (PR #220). 1.0.0 gjenstår.

Ikke krysset av:
- Gå-knappene og 125 %-oppsettet løses først når PR #253 flettes.
- A9 står fortsatt som `in-progress` i sprint-status.

### Åpne punkter
Ingen nye.
