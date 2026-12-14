# Skjermbilder fra manuell sjekk 13. desember 2026

Skjermbildene fra sjekkene for hånd: ekte GPU og 3D, Windows-skalering 125 % og 150 %, målstørrelse, story 4.13 og rettingene etterpå. Resultatene
står i [testplanen](../../manual-test-plan.md), og økta er logget i
[manuell-sjekk-gpu-skalering](../../../../../.logs/elisabeth-sandberg/953-2026-12-13-13-47-30-manuell-sjekk-gpu-skalering.md).

Oppsett: build `2791e55`, Microsoft Edge i vindu styrt av Playwright, WebGL på laptopens egen GPU (Intel UHD Graphics,
Direct3D 11), seed 115, plan (c) som i `e2e/helpers.ts`. Bildene er tatt med Claude for Elisabeth Sandberg.

## Story 4.13: byggegropen i grunnarbeid (uke 12)

Bestått: gropa, jordhaugen og gravemaskinen vises både i oversikten og mens man går.

| Oversikt ved «Forurenset grunn», grunnarbeid 0 %          | Gange fra brakkedøra                            | Snudd litt                                       |
| --------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------ |
| ![Oversikt med byggegropen](4-13-grop-oversikt-uke12.png) | ![Gange mot byggegropen](4-13-grop-gange-1.png) | ![Gropa og gravemaskinen](4-13-grop-gange-2.png) |

## Story 4.13: lysene i innredningen

Bestått: ingen varme vinduer ved 0 % innredning, om lag halvparten ved 58 % (regelen er innredning × 0,85). Helt
inntil er et lyst vindu en flat gul flate, ikke et rom man ser inn i (pynt). Å gå inn døra og se rommene er ikke prøvd.

| Uke 52, innredning 0 %                              | Uke 59, innredning 58 %, oversikt                           | 58 % under gange                                        |
| --------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------- |
| ![Ingen lys ved 0 %](4-13-lys-0-prosent-uke52.png)  | ![Oversikt ved 58 %](4-13-lys-58-prosent-oversikt.png)      | ![Lyse vinduer ved 58 %](4-13-lys-58-prosent-gange.png) |
| **Nærmere fasaden**                                 | **Helt inntil et lyst vindu**                               |                                                         |
| ![Fasaden ved 58 %](4-13-lys-58-prosent-fasade.png) | ![Et lyst vindu er en flat flate](4-13-lys-vindu-naert.png) |                                                         |

## Ekte GPU og 3D

3D-kortet lastet uten feil i konsollen, 54 og 38 bilder/s i to runder mens stadium 2 spilte.

| Rett etter godkjent plan                          | Uke 39, tett bygg                | Uke 52, teknikk og innredning    |
| ------------------------------------------------- | -------------------------------- | -------------------------------- |
| ![3D ved godkjent plan](gpu-3d-godkjent-plan.png) | ![3D i uke 39](gpu-3d-uke39.png) | ![3D i uke 52](gpu-3d-uke52.png) |

## Windows-skalering 125 % (1514 × 734 CSS-piksler)

Rad 1–4 bestått. Oppfølging: i stadium 2 blir 3D-kortet svært lavt, og linja «Høyde 28 m …» kappes nederst.

| Start                                              | Konsept                                            | Tidsplan                                          |
| -------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------- |
| ![Start ved 125 %](skalering-125-start.png)        | ![Konsept ved 125 %](skalering-125-konsept.png)    | ![Tidsplan ved 125 %](skalering-125-tidsplan.png) |
| **Legg frem**                                      | **Stadium 2**                                      |                                                   |
| ![Legg frem ved 125 %](skalering-125-leggfrem.png) | ![Stadium 2 ved 125 %](skalering-125-stadium2.png) |                                                   |

## 1440 × 900 (100 %)

| Konsept                        | Tidsplan                       | Legg frem                       |
| ------------------------------ | ------------------------------ | ------------------------------- |
| ![Konsept](1440-konsept.png)   | ![Tidsplan](1440-tidsplan.png) | ![Legg frem](1440-leggfrem.png) |
| **Stadium 3: resultat**        |                                |                                 |
| ![Resultat](1440-resultat.png) |                                |                                 |

Startskjermen (`1440-start.png`) ble fjernet 2026-12-14: bildet var helt hvitt.

## Runde 2, 13. desember kveld

Build `1a24b90`, samme oppsett (Edge i vindu, Intel UHD, seed 115, plan (c)). Logget i
[manuell-sjekk-runde-2](../../../../../.logs/elisabeth-sandberg/946-2026-12-13-22-55-00-manuell-sjekk-runde-2.md).

### Story 4.13 rad 4: inn hoveddøra (uke 64, overlevering)

Bestått: innredede rom med parkett, vegger, dør med karm mot korridoren, takarmatur og pulter med stoler. En søyle
står midt i hoveddøra, så man må gå rundt den.

| Inne i et rom, pult og stol                | Rommet sett fra døråpningen                 |
| ------------------------------------------ | ------------------------------------------- |
| ![Pult i uke 64](4-13-inne-pult-uke64.png) | ![Rommet i uke 64](4-13-inne-rom-uke64.png) |

### Windows-skalering 150 % (emulert: 1280 × 610 CSS-piksler, DPR 1,5)

Rad 1–4 bestått. Oppfølging: 3D-kortet er 120 px høyt, linja «Høyde 28 m …» kappes, og ved en hendelse dekker
snakkeboblen gå-knappen på kortet.

| Tidsplan                                          | Stadium 2                                          | Stadium 2, hendelse                               |
| ------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------- |
| ![Tidsplan ved 150 %](skalering-150-tidsplan.png) | ![Stadium 2 ved 150 %](skalering-150-stadium2.png) | ![Hendelse ved 150 %](skalering-150-hendelse.png) |

### Forberedte svar på Oppdrag uten nøkkel

Bestått: «Hva betyr målet for kostnad?» gir målsvaret, «Hva betyr margin?» gir styringslinja.

![Oppdrag, to forberedte svar](oppdrag-forberedte-svar.png)

### Etter rettingen (gren `fiks/dor-boble-3d-kort`)

Gå-knappen ligger over snakkeboblen. Ved 125 % viker målelinja, og bildet er 141 px. Ved 150 % ligger gå-raden på
bildet med mørk bakgrunn, og ingenting kappes. Se testplanen, seksjon «Laptops with display scaling».

| 125 %, hendelse                                                         | 150 % (emulert), hendelse                                               |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| ![Hendelse ved 125 % etter fiks](skalering-125-hendelse-etter-fiks.png) | ![Hendelse ved 150 % etter fiks](skalering-150-hendelse-etter-fiks.png) |

### 1440 × 900: risiko, hendelse og debrief

| Risiko og reserve                     | Hendelse med valg («Forurenset grunn»)  | Debrief: «Det som betydde mest»            |
| ------------------------------------- | --------------------------------------- | ------------------------------------------ |
| ![Risiko og reserve](1440-risiko.png) | ![Hendelse med valg](1440-hendelse.png) | ![Det som betydde mest](1440-viktigst.png) |
