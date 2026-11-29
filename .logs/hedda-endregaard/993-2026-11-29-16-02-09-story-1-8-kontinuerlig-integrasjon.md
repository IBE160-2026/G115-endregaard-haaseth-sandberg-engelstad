# Story 1.8: kontinuerlig integrasjon

## 2026-11-29 kl. 16:02 — Hedda Endregaard

### Oppgave
«lag story 1.8»: en GitHub Action som kjører lint, tester og bygg for `FraTomtTilTak/app` på hver pull request, siden Vercel ikke kjører tester.

### Plan
- `bmad-build`, kortruten (oneshot): én ny workflow-fil, ingen åpne spørsmål.
- Ny gren `ci/1-8-continuous-integration` fra `chore/1-7-linter-and-formatter` (Hedda valgte dette, siden 1.7 ikke er flettet ennå).
- Spec: [spec-1-8-continuous-integration.md](../../FraTomtTilTak/implementering/spec-1-8-continuous-integration.md).

### Resultat
- `.github/workflows/ci.yml` (ny): kjører på `pull_request`, push til `main` og manuelt. Node 22, `npm ci`, `npm run lint`, `npm test`, `npm run build` i `FraTomtTilTak/app`. Testene for `api/` kjører i `npm test`. Bare PR-kjøringer avbrytes av nyere push; kjøringer på `main` fullføres alltid.
- `README.md`: én linje om CI. Sprintstatus: 1.8 → `review`.
- Lokalt på Node 26: lint ok, 90 tester grønne, bygget ok. En lokal kjøring på Node 22 ble ikke tillatt, så første kjøring på GitHub er Node 22-sjekken.
- På GitHub: Hedda har kontrollert at CI-sjekken på PR #16 er grønn (Node 22, kjøretid 18 sekunder). Første halvdel av akseptkriteriet er dermed bekreftet.
- Rød test på PR #16 (Hedda ba om den): commit `7106fe1` la til `src/ciRedTest.ts` med doble anførselstegn. Lint feilet lokalt (exit 1), og på GitHub ble CI-sjekken rød: steget `npm run lint` feilet, test og bygg ble hoppet over ([kjøring](https://github.com/IBE160-2026/G115-endregaard-haaseth-sandberg-engelstad/actions/runs/46276952060/job/141390229333)). Commit `45d8051` tilbakestilte den, og sjekken ble grønn igjen på 12 sekunder ([kjøring](https://github.com/IBE160-2026/G115-endregaard-haaseth-sandberg-engelstad/actions/runs/46277051904/job/141390543151)). Akseptkriteriet «a failure shows on the pull request» er dermed bekreftet. Ingenting er merget.
- Blind Hunter-gjennomgangen ga 11 funn. Rettet: avbrudd bare på PR, `checkout`/`setup-node` v5, README-teksten om Vercel, notat om PR-base. Resten er avvist med begrunnelse i specens triagelogg.
- Commit `aea814b`. Grenen `ci/1-8-continuous-integration` er pushet til `origin` (2026-11-29). Hedda opprettet [PR #16](https://github.com/IBE160-2026/G115-endregaard-haaseth-sandberg-engelstad/pull/16) mot `chore/1-7-linter-and-formatter` med tittelen og beskrivelsen Claude skrev. PR-en er åpen og ikke merget.
- Den lokale sikkerhetskopien `FraTomtTilTak/implementering/epic-1-context.local-2026-11-23.md` (laget i story 1.3, aldri committet) er slettet på Heddas ønske. Den committede `epic-1-context.md` er nyere og dekker innholdet.

### Åpne punkter
- Gruppen ser gjennom [PR #16](https://github.com/IBE160-2026/G115-endregaard-haaseth-sandberg-engelstad/pull/16) før merge. PR #15 (story 1.7) merges først. Etter merge settes 1.8 til `done` i sprintstatus.
- En gruppe-admin skrur på branch protection som krever CI-sjekken før merge. Til da stopper en rød sjekk ikke en merge.
