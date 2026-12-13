# Oppdrag forberedt svar

## 2026-12-13 kl. 13:40 — Elisabeth-himolde

### Oppgave
Vurdere de forberedte svarene på Oppdrag: «Hva betyr målet for kostnad?» ga MNOK-forklaringen (åpent punkt fra [status-og-nettlesersjekk](961-2026-12-11-15-15-00-status-og-nettlesersjekk.md)). Rette det og hake av punktet i `issues.md`.

### Plan
- Spore fritekst-matchingen i `app/src/ai/prepared.ts` (`nearestPrepared`: flest felles ord over 2 bokstaver i spørsmål + nøkkelord vinner, stegets egne svar vinner uavgjort).
- Rette nøkkelordene i `app/src/content/prepared.ts` og låse oppførselen med tester.

### Resultat
- Årsak: «Hva betyr målet for kostnad?» delte bare «hva» med `oppdrag-maal` («Hva er målene?», nøkkelord `mål`, …), men «hva» og «betyr» med MNOK-chipen («Hva betyr MNOK?»). Matchingen er ordrett, så «målet» traff verken «målene» eller «mål». MNOK vant 2–1.
- Rettet: `oppdrag-maal` har fått nøkkelordene `målet`, `kostnad`, `kostnadsmålet`, `tid` og `tidsmålet`. Spørsmålet gir nå målsvaret (3–2).
- Nye tester i `app/src/ai/prepared.test.ts`: målspørsmål på Oppdrag gir `oppdrag-maal`, «Hva betyr MNOK?» og «Hva skal jeg gjøre i stage 1?» gir fortsatt sine svar, og «Hva er forventet kostnad?» på Risiko og «Hvor lang tid tar råbygget?» på Tidsplan blir på sitt eget steg.
- `npm test` består (1859), `npm run lint` er grønn.
- Gren `fiks/oppdrag-forberedt-svar-maal`. Kodeendringen er ikke committet ennå.
- Gjennomgikk de andre Oppdrag-svarene: «Hva skal jeg gjøre i stage 1?» og MNOK-chipen treffer riktig. Feilen gjaldt bare forberedte svar (uten nøkkel); med nøkkel svarer modellen ut fra faktaene.

### Åpne punkter
Ingen.
