# Skjermbilder fra manuell sjekk 13. desember 2026 (Oskar)

Skjermbildene fra sjekkene for hånd på Oskars laptop: F7 og F9, byblokken, bygget steg for steg, Windows-skalering
150 %, inngangsdøra i story 4.13, tastaturradene i story 6.4 og ytelsesrunde 1. Resultatene står i
[testplanen](../../manual-test-plan.md) og i [ytelsesarket](../../performance-and-timing.md).

Oppsett: build `ba0024b` (`main` etter PR #220), Microsoft Edge 159 i vindu styrt av Playwright, WebGL på laptopens
egen GPU (Lenovo 83DJ, Intel Arc Graphics, Direct3D 11), seed 115, plan (c) som i `e2e/helpers.ts`. Bildene er tatt
med Claude for Oskar Lia.

## F7 og F9: AI-veien og plan mot faktisk

Rad 1–11 bestått. Oppfølging: ved 1024 px er diagrammet i «Plan mot faktisk» bredere enn kolonnen, så hele kolonnen
ruller sidelengs.

| Tidsplan: 5 uker avvist                                      | Første kort i Din vei mot AI-veien                    | Budsjettbroen                            |
| ------------------------------------------------------------ | ----------------------------------------------------- | ---------------------------------------- |
| ![5 uker avvist med § 21-7](f7f9-tidsplan-5-uker-avvist.png) | ![Første kort](f7f9-din-vei-forste-kort.png)          | ![Budsjettbroen](f7f9-budsjettbroen.png) |
| **Plan mot faktisk, 1440 px**                                | **Plan mot faktisk, 1024 px**                         |                                          |
| ![Plan mot faktisk](f7f9-plan-mot-faktisk.png)               | ![Kuttet ved 1024 px](f7f9-1024-plan-mot-faktisk.png) |                                          |

## Byblokken (story 2.12)

Rad 2 bestått: bygget, taket og den stiplede grenselinja er inne i kortet i alle 72 bildene (hvert system, 3 og 8
etasjer, ett bilde hvert 7,5 s i ett minutt). Rad 4 bestått for plasstøpt og prefab: om lag en tredjedel av vinduene er
varme, og de samme fagene på bakkeplan er lyse ved 5 og 6 etasjer.

| Plasstøpt, 8 etasjer, ett minutt                              | Prefab, 3 etasjer, ett minutt                              |
| ------------------------------------------------------------- | ---------------------------------------------------------- |
| ![8 etasjer i ett minutt](byblokk-plasstopt-8-ett-minutt.png) | ![3 etasjer i ett minutt](byblokk-prefab-3-ett-minutt.png) |
| **Lyse rom, 5 etasjer**                                       | **Lyse rom, 6 etasjer**                                    |
| ![Lyse rom ved 5 etasjer](byblokk-lyse-rom-5-etasjer.png)     | ![Lyse rom ved 6 etasjer](byblokk-lyse-rom-6-etasjer.png)  |

## Bygget steg for steg (story 2.14)

Bildene er fra CDP-skjermopptaket, tiden står i millisekunder etter klikket. Rad 3 og 7 bestått. Oppfølging: første
gang massivtre velges, står siden stille i om lag 0,9 s før veggen begynner å komme opp.

| Første valg av massivtre (40, 952, 1 052, 1 168 ms) | Andre valg av massivtre                      | Redusert bevegelse                                           |
| --------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------ |
| ![Første valg](2-14-massivtre-forste-valg.png)      | ![Andre valg](2-14-massivtre-andre-valg.png) | ![Redusert bevegelse](2-14-massivtre-redusert-bevegelse.png) |

## Windows-skalering 150 %

Rad 1, 2 og 4 bestått, rad 3 delvis. Oppfølging: «Bruk forslaget» kappes i Tidsplan-kortet ved 1272 px, og 3D-bildet i
stadium 2 er lavt (139 px ved 1272 × 668, 120 px ved 1272 × 588, der linja «Høyde 28 m …» ikke vises).

| Tidsplan, 1272 × 668                              | Stadium 2, 1272 × 668                              | Stadium 2, 1272 × 588 (1080p)                                     |
| ------------------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------- |
| ![Tidsplan ved 150 %](skalering-150-tidsplan.png) | ![Stadium 2 ved 150 %](skalering-150-stadium2.png) | ![Stadium 2 ved 150 % på 1080p](skalering-150-1080p-stadium2.png) |

## Story 4.13: inn og ut inngangsdøra (uke 64, overlevering)

Rad 4 bestått delvis: døra, rommene og skrivebordene vises; lysene inne er ikke sett.

| Foran døra                                         | Inne                            | Ute igjen, snudd mot døra        |
| -------------------------------------------------- | ------------------------------- | -------------------------------- |
| ![Foran inngangsdøra](4-13-foran-inngangsdora.png) | ![Inne i bygget](4-13-inne.png) | ![Ute igjen](4-13-ute-igjen.png) |

## Tastatur (story 6.4) og ytelse

| Hopp-lenken til Rådgiver                      | Måling etter stadium 2 (stand-in, se ytelsesarket) |
| --------------------------------------------- | -------------------------------------------------- |
| ![Gå til Rådgiver](6-4-hopp-til-radgiver.png) | ![Målepanelet](ytelse-maaling.png)                 |
