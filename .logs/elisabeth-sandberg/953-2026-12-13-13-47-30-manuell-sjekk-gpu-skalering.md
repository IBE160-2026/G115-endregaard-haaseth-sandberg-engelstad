# Manuell sjekk: GPU, skalering, målstørrelse og 4.13

## 2026-12-13 kl. 13:47 — Elisabeth-himolde

### Oppgave
Kjøre sjekkene som sto igjen for hånd: skjermleser, ekte GPU og 3D, Windows-skalering og målstørrelse (6.4 rad 11), og story 4.13: byggegropen mens man går i grunnarbeid og lysene i innredningen. Føre resultatene i testplanen.

### Plan
- Claude in Chrome var ikke tilgjengelig; Playwright styrte Edge i vindu (ikke headless), så WebGL gikk på Intel UHD (Direct3D 11).
- Plan (c) med frø 115 på `main` (`2791e55`), gange ved hver hendelse og ved 58 % innredning; målstørrelse målt på hver skjerm; skalering på venstre skjerm, som står på 125 %.
- NVDA er ikke installert, så skjermleserradene ble sjekket med en erstatning (roller, navn, live-regioner, fokus).

### Resultat
- `FraTomtTilTak/app/docs/manual-test-plan.md` (commit `e987382`, branch `docs/manuell-sjekk-gpu-skalering`): runde for ekte GPU under 3D-kortet (54 og 38 fps), runde 1 for skalering 125 % (rad 1–4 bestått, rad 5 som stand-in), ny seksjon for story 4.13 (rad 1–3 bestått, rad 4 ikke nådd), rad 11 i 6.4 bestått, og skjermleser-erstatningen.
- Skjermbildene (21 stk., 5,7 MB) ligger i [`FraTomtTilTak/app/docs/skjermbilder/2026-12-13/`](../../FraTomtTilTak/app/docs/skjermbilder/2026-12-13/README.md), med en bildeside som viser dem på GitHub; testplanen lenker dit fra hver runde.
- `npm ci` slettet deler av `node_modules` mens brukerens egen `vite`/`vercel dev` kjørte; reparert med `npm install`.

### Åpne punkter
- Lenke til skjermbildene fra vedlegget i `G115_Refleksjonsrapport.md` (del 8), når den andre økta har committet endringene i rapporten.
- Full gjennomspilling med NVDA eller Forteller (skjermleserradene 1–7 i 6.4).
- Windows-skalering 150 %.
- 125 %: 3D-kortet i stadium 2 er svært lavt, og linja «Høyde … tomt 548 m²» kappes nederst.
- Stadium 2 har to gå-knapper i 3D-regionen («Gå rundt på byggeplassen» og «Gå rundt på plassen»); skjermleseren hører begge.
- 4.13 rad 4: gå inn døra og se rom, lys og pulter.
