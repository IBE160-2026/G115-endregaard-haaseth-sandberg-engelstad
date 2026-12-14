# Refleksjonsrapport renskrevet

## 2026-12-14 kl. 17:34 — Oskar Lia

### Oppgave
Oskar ba om å fullføre story 6.3 og renskrive `G115_Refleksjonsrapport.md` ved å fjerne unødvendige linjer. Rapporten skal være på 5000 ord eller mindre, og gruppas egne beskrivelser og resonnementer skal beholdes.

### Plan
- 6.3: sjekke status på `main` etter `git pull`.
- Rapporten: telle ord per seksjon. Kutte KI-skrevne faktalister, tidslinjer, kildelinjer og gjentakelser først, og deretter hele setninger i gruppas tekster, uten omskriving.
- Oskars valg (spurt i økten): 7.4 skal stå urørt, og stavefeil rettes ikke (i tråd med Tronds valg i `fc29df1`).
- Gren: `docs/refleksjonsrapport-renskriv`.

### Resultat
- 6.3 var allerede `done` på `main` (`44103ac`, 13. des.), og testrunde R2 (Elisabeth, 14. des.) er bestått. Ingenting å gjøre.
- Rapporten gikk fra ca. 9070 til 4922 ord, med vedlegg. Den første tellingen (6592, `wc -w`) var feil fordi æ/ø/å delte ordene, så det ble talt på nytt med Node (ord = token med bokstav eller tall).
- 7.4 er byte for byte lik `main` (kontrollert med `cmp`).
- 2.2–2.4 er kortet til gruppas egne avsnitt og noen få faktalinjer, og statusen er oppdatert (bare 6.6 gjenstår). 7.3 viser nå til Tronds 7.4 i stedet for å gjenta den. Vedleggene er samlet i A–C. Spørsmålene fra malen står som korte overskrifter i nummerlistene i 6.2 og 6.3. Ordantallet er fylt inn: «ca. 4900».
- Commit `9738f9c`.
- `refleksjon-prd.md` er `status: final` på `main`. Påminnelsen i starten av økten bygde på en `main` som ikke var oppdatert.

### Åpne punkter
- Gruppa leser gjennom den kortede rapporten før innlevering 15.12. kl. 15:00. Mange setninger fra alle fire er tatt ut, men 7.4 er urørt.

## 2026-12-14 kl. 20:11 — Oskar Lia

### Oppgave
Oskar fikk vite at intro og vedlegg ikke teller med i ordantallet, og ba om en ny vurdering med utgangspunkt i teksten før kuttet.

### Plan
- Telle originalen (`main`) og forslaget på nytt, med bare punkt 2–7.
- Bruke plassen som ble ledig til å legge tilbake gruppas egne setninger ordrett, og ta vedleggene tilbake slik de var.

### Resultat
- Originalen: 8677 ord i punkt 2–7 (7.4 er 1589 av dem). Den nye regelen sparer bare ca. 390 ord, så det store kuttet trengs fortsatt.
- Lagt tilbake ordrett fra originalen: 2.2 (GitHub-setningen), 3.2 (avsnittet om gruppedynamikk), 4.1 (BMAD-setningene), 4.2 (byggesteiner) og 6.1 (avslutningen). Vedleggene er som på `main`, og ordantallet er fylt inn.
- Punkt 2–7 teller nå 4955 ord. 7.4 er fortsatt identisk med `main`.
- Commit `4b10a1a`. Oskar godkjente utformingen, så den er pushet til PR #258 sammen med siste `main` (merge `d4dc86b`, rapporten uendret av mergen). PR-beskrivelsen er oppdatert med de nye tallene.

### Åpne punkter
- PR #258 er satt som utkast (draft) til alle fire har lest. Når alle har lest: sett den som klar (`gh pr ready 258`), og la en av de andre godkjenne og flette før innlevering (står allerede i issues.md).
