# Skjermleser-forteller-edge

## 2026-12-14 kl. 23:52 — Elisabeth-himolde

### Oppgave
Åpne spillet i en vanlig nettleser for skjermlesertesten i 6.4 (full gjennomspilling med NVDA eller Forteller), og deretter føre resultatet inn i PR #280 og lukke det åpne punktet.

### Plan
- Åpne `http://localhost:5173/` i standardnettleseren (dev-serveren kjørte allerede).
- Elisabeth testet selv. NVDA er ikke installert, så hun brukte Forteller i Edge.
- Føre resultatet inn i `FraTomtTilTak/app/docs/manual-test-plan.md` og lukke punktet i `issues.md` på grenen `docs/tallsjekk-q22` (PR #280).

### Resultat
- Elisabeth meldte at alle rader (1–7) er bestått med Forteller i Edge, build `76c9182`.
- I testplanen ble resultatkolonnen i skjermlesertabellen oppdatert for alle rader med «Pass, 2026-12-14 (Elisabeth, Narrator in Edge)». Feilene i Safari fra Heddas runde 1 og 2 står fortsatt i tabellen, merket «in Safari». Overskriften nevner nå Narrator. Nytt avsnitt: «Screen reader round 3». I runde 1 (part) har «A full playthrough … remains» fått en henvisning til runde 3.
- Lukket i `issues.md`: «full gjennomspilling med NVDA eller Forteller (skjermleserradene i 6.4)», fra [manuell-sjekk-gpu-skalering](953-2026-12-13-13-47-30-manuell-sjekk-gpu-skalering.md).
- Commit `056800a` på `docs/tallsjekk-q22`.

### Åpne punkter
Ingen. Heddas punkter om Safari (rad 2 og 5) er lukket på main (PR #279) og står som kjent avvik i README og refleksjonsrapporten (PR #269). Elisabeth bekreftet at dette er avklart. Etter å ha hentet main inn i grenen sier testplanen dette i stedet for «stay open».
