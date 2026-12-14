## Sesjonslogg

Når en oppgave eller økt avsluttes, før sluttoppsummeringen, bruk `sesjonslogg`-skillen: dokumenter Oppgave + Plan + Resultat + åpne punkter i `.logs/<bruker>/`, og før åpne punkter i `.logs/<bruker>/issues.md`. Skillen committer loggfila lokalt; push gjør du selv. Gruppens egne regler for commit og språk gjelder foran dette.

## Arkivet er historikk

Alt for prosjektet ligger i `FraTomtTilTak/`: koden i `app/`, planene i `planlegging/`, stories og sprintstatus i `implementering/`.

`02. Arkiv/` holder det *Fra tomt til tak* har erstattet: gamle planer, v0.x-specs og AI_BYGGplant med agentene. Ikke rediger filene der, og ikke bygg krav, regler eller kode på dem med mindre noen ber om det. Det er greit å lese i arkivet for å hente ideer, men si da hvilken fil ideen kommer fra. Eneste planlagte unntak: story 3.7 kopierer og tilpasser serverkode fra `02. Arkiv/AI_BYGGplant/server` (kopieres, importeres aldri).

## Git: work on a branch, never directly on main

Each member's Claude Code has its own memory; only this file is shared. So these rules apply to everyone:

- **Start:** `git switch main`, `git pull`, then `git switch -c <type>/<short-name>` (for example `docs/r31-r34`, `fiks/…`, `feat/…`). One branch per task.
- **Never commit or push directly to `main`.** Push the branch (`git push -u origin <branch>`) and open a pull request to `main` on GitHub. Another member approves before it is merged.
- **Before the pull request:** `git pull origin main` into the branch and resolve any conflicts there, not on `main`.
- **G115 files** (`G115_Changelog.md`, `G115_Dilemmas.md`) and the session log are updated in the same branch as the change they describe.
- Keep branches short-lived, and delete them after merging, so pull requests are not left pointing at old branches.
