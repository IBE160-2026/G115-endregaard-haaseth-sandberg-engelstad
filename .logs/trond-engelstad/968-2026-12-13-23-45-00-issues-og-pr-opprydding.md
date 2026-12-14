# Issues- og PR-opprydding

## 2026-12-13 kl. 23:45 — Trond Engelstad

### Oppgave
Trond ba om å lukke det som kan lukkes, slik at ingenting står utestående på ham før innleveringen 15. desember.

### Plan
- Samle de fire åpne pull requestene hans (#247, #208, #217, #210) i én, slik at bare én godkjenning gjenstår og `issues.md` ikke kolliderer mellom dem.
- Gå gjennom hvert åpne punkt i `issues.md` mot `main` og GitHub, og lukke det repoet viser er løst eller erstattet.

### Resultat
- Grenene `docs/refleksjon-trond-2` (#208), `docs/a-pluss-plan` (#217) og `chore/log-opprydding` (#210) er flettet inn i `docs/refleksjonsrapport-trond-punkt-6` (#247) sammen med siste `main`. Eneste konflikt var `issues.md`, der begge sider er beholdt. #208, #217 og #210 er lukket med en kommentar som peker til #247.
- 22 punkter i `issues.md` er lukket, hvert med begrunnelse på linja (kode på `main`, flettede PR-er, regelrevisjon 9 og 14, testrunde 2 fra 13. desember, eller at punktet er erstattet).
- `a-pluss-plan-2026-12-12.md` har fått en merknad øverst om at den er historikk og at F7 og F9 kom via PR #220, slik Oskar ba om i #217.
- Dilemma-oppføring 2 fra 11. desember peker nå til Oskars løsning for AI-veien.
- Refleksjonsrapporten 2.1 og 2.3 sier nå Claude Sonnet 5.5 (Haiku fram til 13. desember), som i `app/api/_lib/adviser.js`.
- Ingen tester er kjørt; bare dokumenter er endret. Rapporten er ca. 9242 ord.

- Senere samme kveld, etter beskjed fra Trond: språkvasken er tatt helt ut av rapporten. 6.1–6.3 står igjen med ordene hans (med de åtte rettingene han selv ba om i 6.1), 7.4 står ordrett slik han limte den inn, og merknaden om språkvask til slutt er fjernet. Grunnen er at teksten ikke skal kunne oppfattes som skrevet av KI. Trond har sett i nettleser at vinduene ikke flimrer, og lukket de gjenstående testpunktene og story 3.9 fordi prosjektet er ferdig.
- Oskar, Elisabeth og Hedda er bedt om gjennomgang av PR #247.

### Åpne punkter
- Et annet medlem godkjenner PR #247.
- Til gruppa: lengden på rapporten, gjennomgang av #203 og #204, de nye hendelsestekstene, og oppgaveteksten i `01. Admin`.
