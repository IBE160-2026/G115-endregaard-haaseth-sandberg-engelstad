# Zoom-sjekk: kjente feil ved 125 % og 150 %

## 2026-12-14 kl. 23:59 — Elisabeth-himolde

### Oppgave
Sjekke tre åpne punkter i nettleseren: 3D-kortet i stadium 2 ved 125 % og 150 % etter at #253 er flettet, de 12 px som siden scroller ved 1272 × 588, og at «Bruk forslaget» kappes i Tidsplan-kortet ved 1272 px. Elisabeth bestemte at funnene føres som kjente feil, fordi det ikke er tid til å rette dem før innleveringen, og at de legges inn i PR #280.

### Plan
- Midlertidig Playwright-test (slettet etterpå) med skalering som på Windows: 1536 × 730 med faktor 1,25, og 1272 × 588 med faktor 1,5. Plan (c), seed 115, `kvalitet=middels`. Målte stadium 2 ved start og ved «Forurenset grunn», og målte Tidsplan.
- Prøvde en mulig CSS-retting direkte i nettleseren (`addStyleTag`) uten å endre koden.
- Bygger videre på [ci-3d-kort-terskler](938-2026-12-14-20-45-08-ci-3d-kort-terskler.md) og [fiks-dor-boble-3d-kort](945-2026-12-13-23-40-00-fiks-dor-boble-3d-kort.md).

### Resultat
- **3D-kortet i stadium 2 (ok):**
  - 125 %: kortet er 288 px, stadiet 184 px, og bunnlinjen vises helt inne i kortet.
  - 150 %: kortet er 200 px, stadiet 129 px, og bunnlinjen er skjult slik tersklene fra #253 skal gjøre.
  - Ingenting kappes ved noen av dem.
  - Ved 150 % dekker knappen «Gå rundt på byggeplassen» en del av snakkeboblen ved en hendelse. Ved 125 % dekker den bare kanten av boblen.
- **12 px scroll:** Årsaken er `--frame-min-height: 600px` (`FraTomtTilTak/app/src/styles.css:107`) i et vindu som er 588 px høyt. Det gjelder alle skjermer, også Tidsplan. Det er ikke stadium 2 som gjør det.
- **«Bruk forslaget»:**
  - Kappes med 38 px. `duration-fields` er et `<fieldset>`, og et fieldset blir aldri smalere enn innholdet. Teksten «hele uker, minst 12» på Prosjektering-raden har `nowrap`, så fieldsetet blir 379 px bredt mens kortet har 322 px.
  - `min-inline-size: 0` på fieldsetet, og linjeskift i den teksten, retter det i nettleseren. Er ikke lagt inn i koden.
  - Ved 125 % kappes ingenting.
- **Endret:**
  - `README.md` («Known gaps left at hand-in»): linja om layout har funnene og årsakene, og at det ikke var tid til å rette dem før innleveringen.
  - `issues.md`: tre punkter er lukket som lagt bort eller løst.
- Skjermbildene ligger i scratchpad (`C:\Users\eliza\AppData\Local\Temp\claude\s\359876534686\scratchpad\shots\`), ikke i repoet.

### Åpne punkter
Ingen. Funnene står som kjente feil i README, og gruppa har satt strek før innleveringen.
