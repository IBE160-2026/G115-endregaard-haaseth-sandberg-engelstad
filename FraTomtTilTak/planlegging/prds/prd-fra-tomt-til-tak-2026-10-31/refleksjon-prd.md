---
title: "Reflection: answers to Bård's PRD feedback, §7"
status: draft
created: 2026-11-18
updated: 2026-12-11
answers: tilbakemelding-prd.md §7 (2026-11-12)
---

# Reflection on the PRD: answers to Bård's two questions

> **DRAFT — not the group's answer yet.** Claude Code wrote this draft on 2026-11-18 from the group's logs (`.logs/`, the `.memlog.md` files in `FraTomtTilTak/planlegging/` and `FraTomtTilTak/G115_Dilemmas.md`). Bård asked the group directly, so **every member adds their own input below before submission**, and the answers are rewritten in the group's own words. Then `status` becomes `final`.

## Before submission: everyone adds their input

| Member | Input added (section "Input from the group") | Read and approved the final answers |
|---|---|---|
| Trond Engelstad | [x] | [x] |
| Oskar Lia | [x] | [ ] |
| Hedda Endregaard | [x] | [ ] |
| Elisabeth Sandberg | [x] | [ ] |

**How:** write a few lines under your name in "Input from the group" (Norwegian or English, rough notes are fine) and tick your box. Or tell Claude Code "legg inn mitt refleksjonsinnspill" in a session; `CLAUDE.md` tells it what to do with the input.

**Where input ends up** (Claude Code or the member does this when the input is added):

| Input about … | Goes into |
|---|---|
| How we used or corrected the AI (answer 1 or 2) | The draft answers below, in the group's words |
| A choice the AI put to us, and our reply | `FraTomtTilTak/G115_Dilemmas.md`, prompt + reply word for word + result |
| A decision that changes a requirement | `prd.md` (and its `.memlog.md`), via a pull request |
| Something still to do | The member's own `.logs/<name>/issues.md` |

---

## Who did what (from the logs)

Facts for both answers. Check that your own row is right.

| Who | What the logs show | Source |
|---|---|---|
| **Trond** | Built ByggAPP v0.1–v0.5 with Claude Code (game, 3D site, AI roles), including three test rounds with comments. Made the two earlier ideas: the brief of 29 Oct and AI_BYGGplant v0.1–v0.5. Restructured the repo (29 Oct and 18 Nov). Approved PR #2 and #3, and the R30 fix on 18 Nov. On 22 Nov: built story 1.6 (removed the v0.5 code, with a review by three AI reviewers) and wrote the draft `save-code-context.md` (what a playthrough code must hold). Since then: marked story 3.9 done (6 Dec), and on 7 Dec built story 5.4 with Claude Code: the first three debrief sections (*Resultat*, *Budsjettbroen*, *Det som betydde mest*) against fixed data from worked examples (d) and (k), with three AI reviewers; 18 findings, 9 fixed. Oskar finished it on 8 Dec with the real bridge and ranking from stories 5.1 and 5.3, and it was merged (PR #121). On 11 Dec: closed retro item A1 (FR-32 to FR-35 point at R31–R34, PR #169) and his part of A9, and ran manual test round 1 himself on Production with a deliberately unrealistic plan of about 5 weeks (12 follow-ups, F1–F12, PR #183). He then had Claude Code rebuild all twelve with seven agents in parallel (`bmad-build`, PRs #192–#205) and merged them the same evening. | `.logs/trond-engelstad/` 975–999, `brief-G115-2026-10-29/.memlog.md` |
| **Oskar** | Proposed the three stages (plan → execute → debrief) and carried out "Fra tomt til tak" with Claude Code: brief, research, PRD, simulation rules, UX, architecture and epics. The product decisions in them were made by the group in its weekly meetings; Oskar brought them into the sessions, which is why the memlogs record them as "Source: Oskar" (23 in the brief, 27 in the PRD, 7 in UX). Challenged the AI on the fire rule and the 30 % warning threshold. Answered Bård's feedback (PR #3). From 30 Nov to 7 Dec Oskar built stories 1.9–1.13 (units, seeded draws, worked examples as tests, the building-block model, risks and bands), 2.4 (the 3D card), 2.11–2.13 (the "Filmisk" restyle, a real-looking building and city block, the floor calculation), 3.10–3.11 (Rådgiver argues for each duration and teaches in a larger window) and 4.1–4.9 (all of stage 2: events, replay and forecasts, overtime and hiring, options, the AI path, the execution surface, the event card, path comparison, milestone status). He also ran the epic 3 retrospective, wrote rules revisions 10 and 11, and brought the figures in `epics.md` to the 171 MNOK target. | `.logs/oskar-lia/`, the `.memlog.md` files, git history; Oskar's input below |
| **Hedda** | Wrote the PRD for ByggAPP (3 Nov) with 22 proposals (P-1 to P-22) and a decisions overview for the group to decide, ahead of the group meeting on 5 Nov. Wrote a PRD draft for AI_BYGGplant (5 Nov). Built stories 1.3 (R33 opportunities, PR #10) and 1.4 (R34 visible forecast, PR #11) with Claude Code (23–24 Nov). Since then: stories 1.7 and 1.8 (Biome linter and CI on every pull request, 29 Nov), 3.1–3.4 and 3.6 (Rådgiver's suggestion and warning rules, the adviser window, "Bruk forslaget", free text without a server, 1–6 Dec) and 5.1–5.3 (the budget bridge, AI trust and learning goals, and the decision-impact ranking, 7 Dec). | `.logs/hedda-endregaard/`, git history |
| **Elisabeth** | Set up the deploy on Vercel (3, 5, 11 and 18 Nov) and owns the Claude key, with the prepaid credit as the cost cap (25 Nov). Built with Claude Code: the rule-gap rules R31 and R32 with worked examples (stories 1.1 and 1.2, 22 Nov) and closed 1.5; the adviser server function with Claude Haiku and the figure guard (25 Nov, story 3.7); the frame and app shell, playthrough state and start screen (2.2, 2.1, 2.3, 29–30 Nov); all of stage 1's steps, Konsept, Tidsplan, milestones, Risiko og reserve, Legg frem and the term explanations (2.5–2.10, 5–6 Dec); the chips and prepared answers (3.5), the Vercel deploy shape (3.8) and the live adviser client (3.9, 6 Dec). Ran the epic 1 retrospective (30 Nov) and the SM-5 live round and `vercel dev` check (retro item B7, 7 Dec). | `.logs/elisabeth-sandberg/` 973–999, git commits on `main` |
| **The group** | Meets every week; all four take part and make the decisions together. Chose "Fra tomt til tak" as the only project, keeping the good parts of the earlier ideas. Confirmed the four PR #3 points on 18 Nov. | `G115_Dilemmas.md`; Oskar's input below |

**What the logs do not show:** the meetings themselves, because only the sessions are logged. Oskar's input confirms that the decisions on the `forslag/tre-stadier` branch were made in the weekly meetings with all four. The others can add how they saw it under their own names.

---

## Draft answer 1

**Bård's question:** *The adviser's suggestions and warnings are rule-based, while free text goes to a language model. How did you decide what the AI could phrase freely, and what would you have done if a reply stated a wrong figure in a test?*

> We split the adviser into two layers from the start. Everything that carries a number or a judgement — suggestions, warnings, reference values, the "both work" closeness rule — is rule-based and computed by the building-block model (FR-9, FR-14, FR-15, R30). The language model only phrases free-text answers, and only within the approved facts the model hands it (FR-17). It can never choose or change anything in the plan. The split follows your feedback on the brief: a pure engine, an AI layer and a view, and a game that runs without keys.
>
> The line moved while we worked. At first we wanted free text to be optional ("det må være et valg"), then made it must-have ("ki skal være en must i språkmodellen"). The assignment text described the AI part poorly, and we first read it as a risk rather than a strength. Once we saw that the point of the course is to use AI, it had to be usable in the game, with a clear line between what the rules decide and what the language model may phrase. We accepted must-have only because the whole game still runs from the README without a key, on prepared answers (NFR-1, UJ-2).
>
> If a reply stated a wrong figure in a test, it would never reach the student. Every number is checked against the model before display; a mismatch discards the reply, shows the nearest prepared answer and counts the discard (FR-17). All automated tests run without a key, including tests with a deliberately wrong figure. SM-5 then measures the live answers: no figure outside the approved facts, and at least 16 of 20 judged useful by two of us independently.
>
> We do not trust the AI's figures blindly because it has been wrong with us before. It claimed the v0.5 engine could be reused, and the code review showed it had to be rewritten. It charged timber 2 MNOK extra for fire until Oskar asked "Er ikke massivt tre bedre enn stål ifht bærende evne ved brannkrav?", and a source check showed steel's fire protection had been left out. In Trond's earlier AI_BYGGplant, a free-form AI drew a 12-storey apartment block when asked for a small cabin, which is exactly why the AI here answers only within approved facts.

## Draft answer 2

**Bård's question:** *FR-32 to FR-37 were added after a review against the assignment text. What in them came from you and what from the AI, and how did you check that they serve the thesis and do not just cover the assignment?*

> Honestly, a lot came from the AI, simply because we had no input values for the project. We had to make a great many choices long before we knew what the work involved, so in the beginning the AI made many of them. Oskar asked Claude Code to check the PRD against the assignment text, and it found gaps: milestones, resource capacity, a cost forecast during stage 2, and resource allocation as a guaranteed decision (`reconcile-research-and-course.md`, A1–A5). It drafted FR-32 to FR-37 and NFR-10 as proposals, and Oskar approved all of them in one decision.
>
> Later we got a clear line on what we wanted and how it should be done, and changed large parts of the thinking behind the game, but we still had to keep within some of the frames set early. What came from us was the decision to keep the whole assignment in scope instead of cutting it, and much of the content: overtime, hiring with crowding, opportunities and the forecast come from Trond's v0.5 game, revised over three test rounds.
>
> We judged the requirements by what we want a player to be left with, and by what the game is meant to make clearer. At first we did not do this, and your feedback showed it: one sentence each, no testable consequences. Since then:
> - each ties back to a learning goal: capacity to "resources have limits", the forecast to "time costs money";
> - FR-32 to FR-35 have rules and worked examples (R31–R34), which the group confirmed together with three other points from PR #3 on 18 Nov; FR-36 became adviser warning rules with tests (story 3.2), and FR-37 is the coverage table in §13;
> - they are prioritised as *should* or *could* (§8.2), so they can never push out the core of the game;
> - while working the forecast we found it gave away the overrun from week 0 and changed it (R34), and while working the ranking we found estimates counted as zero and fixed R30.
>
> We have probably not hit everything we first pictured. Oskar first pictured a general tool to use on real projects: fetch material prices, set up proposals, have the AI point out known pitfalls and help find solutions when problems occur. The assignment asked for a game, so we built a simulator with fixed rules instead, and kept the AI as an adviser within approved facts.
>
> Our lesson: the AI is good at finding gaps against a checklist, but the group has to ask whether each addition serves the thesis before approving it, not after.

---

## Input from the group

Write a few lines under your name: what you did, what you think of the AI's role in the PRD, and whether the draft answers are fair. Rough notes are fine.

### Trond

*Added 2026-11-22, 2026-12-08 and 2026-12-11, word for word from Claude Code sessions. Text outside quotation marks is context added by Claude Code.*

- **On his row in "Who did what":** "ja, det stemmer."
- **The AI's role:** "foreløpig mye avklaringer å lite bruk i selve utviklingen. men i utviklingen av "regjeringskvartelet" ble jeg imponert over hva som ble generert og hvor bra agentene fungerte. Bmad og skills er definitivft en claude styrke."
- **Keeping control of the AI:** "venner meg til å bruke visual studio code, som jeg syntes gir meg lettere og bedre kontroll over hva AIen gjør ved å se i koder, ha filtrer oppe etc."
- **The draft answers (8 Dec, after reading answer 2 as rewritten on 7 Dec):** "godkjent. kryss av."
- **Looking back on the whole period (11 Dec), word for word:**

  > «Vi startet og bygge for tidlig. Vi hadde ikke grunnlag til å gjøre gode valg i starten. Det var "oppfordret" i forelesnignene og begynne så fort GIT var åpnet. Dette gjorde at vi kom til dels litt skeivt ut, og preget hele perioden. Det er dog en læringskurve så etter endt stuide så kan vi mer, og ser tidligere feil selv.
  >
  > Det burde vært laget en klar storymode fra gruppa. Vi fikk oppgaver å velge i, og valgte uten å ha særlig godt grunnlag for det så veien ble til mens vi fulgte forelesninger. Hadde vi hatt en klarere plan så tror jeg vi hadde hatt et bedre produkt. Vi hadde product brief tidlig. denne biten var bra, men skrevet i stor grad av AI, så basen var basert på Ai genererte valg. Jeg tror vi hadde endt opp med et annet produkt om vi hadde startet senere, med bedre grunnlag.
  >
  > gruppearbeidet har fungert bra. Vi har hatt ukenltige møter i over 2 måneder. Vi har gjort mange beslutninger i fellesskap, men det er en som stort sett har skrevet i prosjektet. Dette gjør at noen kommer "høyt" ut på bidragelse og noen "lavere". det er litt dumt for vurderingene og bidrag er ganske likt i gruppa, men AI genererte filer i GH er gjort i fellesskap men telt av den som pushet.»

  Context (Claude Code): this matches Oskar's point in answer 2 that the AI made many early choices because the group had no input values. It is also a counterweight to the commit counts in the reflection report (§2.1), which count the person who pushed.
- **From the earlier apps (Oct–Nov), word for word from `FraTomtTilTak/G115_Dilemmas.md` (ByggAPP v0.4–v0.5) and `02. Arkiv/AI_BYGGplant/G115_Dilemmas.md`:**
  - ByggAPP v0.4, 27 Oct: "spillet er alt for kjedelig. Det er bare masse masse tekst, ingen visualisering av hva som skjer. Bygg 3d modellen sammen med spillet, og ikke som et lite vindu."
  - ByggAPP v0.5, first test round: "1. Vis bedre hvem som snakker. zoom gjerne litt inn på personen. 2.Mindre tekst. det blir veldig repetativt med alle tall og uker hele tiden."
  - AI_BYGGplant v0.1, 29 Oct, the starting idea: "Inputen skal være AI generert uten regler."
  - AI_BYGGplant v0.5, 9 Nov: "appen fungerer ikke som tenkt.Jeg skulle bygge en liten hytte, og det ble valgt  12 etasjers lelighetsbygg. den skal generere det som blir forespurt. ikke mer."
  - Context (Claude Code): the AI_BYGGplant experience is why Rådgiver answers only within approved facts (answer 1). The same two points came back in test round 1 on 11 Dec: too much text and too little visual feedback, and a 3D view that is passive to watch (below).
- **Testing the game as a player (11 Dec, manual test round 1, a plan of about 5 weeks against week 67).** What he said while playing:
  - On the result: "resultatet gikk. Det er ikke OK fordi det er bygget innen 67 uker. Jeg ba den bygge på 5 uker."
  - On the AI's path: "Når jeg velger så ser jeg AIens vei. Den er helt lik som min fordi jeg bruker "som anbefalt" og AI tar også utgangspunktet i min håpløse plan. Det burde den ikke gjort."
  - On Rådgiver at an event, after asking about the archaeological find and getting "no data": "Rådgiver virker litt "dum"", and "Ai burde i tillegg vært klarere på hva som skjer ved valgene til spilleren, uten å nødvendigvis stoppe spilleren."
  - On the 3D view: "Savner og kunne gjøre noe med 3D vinduet. Det flytter litt på seg i passe fart, men er "kjedelig" å bare se på"
  - On the debrief: "ikke noe visuelle tilbakemeldinger om at det ikke gikk. kun tekst."
- **Rebuilding with agents (11 Dec).** Claude Code proposed splitting the twelve follow-ups into seven parts and starting with the two smallest. His reply: "ta alle forbedringsforslag og sett i gang med skills og agenter og bygg om. Avklart med oskar.", then "fiks" for each of the seven parts and "start nå". Seven agents built them in parallel; all seven PRs passed their tests. When Claude Code recommended a review by Oskar, Hedda and Elisabeth before merging the three largest, he replied "merg alt og push". All were merged that evening, and main stayed green (1845 tests). None of it had been tried on a real GPU or with the key, so test round 2 has to cover it.
- **Group work and how his sessions were used (added 2026-12-11):** "jeg synes gruppearbeidet var godt, men hadde  utfordringer med å gjøre større ting da dette var et felles prosjekt. det gjorde at økter jeg hadde alene gikk nesten alltid til små ting som issues, refleksjoner og rette bugs, mens de burde vært brukt til tyngre oppgaver for å fordele tokens bedre"

### Oskar

*Added 2026-11-22 and 2026-12-07, word for word from Claude Code sessions. Text outside quotation marks is context added by Claude Code.*

- **On his row in "Who did what":** "Nei vi gjorde det gjennom møter og jeg utførte bare."
- **Why free text became must-have (answer 1):** "For å ha klar linje, hele hensikten med KI er jo å bruke det, derfor er det et must å kunne bruke det i spillet. Grunnen til vi rotet med dette i starten, var for det var dårøig beskrevet i oppgaven og vi trodde det var negativt, fremofor positivt."
- **Who took part in the decisions:** "ja alle er med i øtene ukentlig og tar beslutninger ssmmen."
- **The AI's role overall:** "Fordeler og ulemper, i starten visste vi ikke noen ting om faget eller hvordan det skulle gjøres før vi bestemte oppgave og startet arbeidet. Det skapte derfor mye kløning for oss og kommunikasjon med KI. Det positive med ki-rns rolle er at den utypder valg og vurdering, som gjør at man får en fortåelse og kan ta valg sammen."
- **Why hiring costs what it does (added 2026-12-07, rules revision 11):** "behold det som idg, i refleksjonen begrunner vi det med hoteller og overnattinger, verktøy og utstyr osv, du ser tegningen". The AI had proposed raising the cost for hired workers, as Oskar asked on 2026-11-25. Oskar kept the figure and gave the reason above. The prompt and reply are in `G115_Dilemmas.md`.
- **FR-32 to FR-37, what came from the AI (answer 2, added 2026-12-07):** "ja mye kom fra Ki, enkelt på grunn av at vi ikke hadde inngangsverdier til prosjektet. Jeg følte at vi måtte gjøre en hel masse valg, lenge før vi visste hva det gikk ut på. Det gjorde at KI sto for mange valg i starten. Senere fikk vi en klar linje hva vi tenker, og hvordan det skal gjøres. Derav endret vi store deler av tanken bak spillet, men måtte likevell holde oss til noen av rammene."
- **How we checked them against the thesis (answer 2):** "Vi vurderte de ut fra hvilke læring vi ønsker at man sitter igjen med, hva som er tanken at \"spillet\" skal gjøre tydeligere. Likevel har vi nok ikke truffet 100% av hva jeg kanskje så for meg, men det har med at vi måtte lage et spill, kontra min tanke på å lage en universell side som kan brukes til å holde i ulike prosjekter. Feks hente inn priser på materialer, sette opp forslag,at ai forteller om kjente fallgruver, ai kan hjelpe oss til løsninger, når problemer skjer osv."
- **The draft of answer 2:** "tilpass svaret ette hva jeg har skrevet over." Claude Code rewrote answer 2 from the two points above.

### Hedda

*Added 2026-11-24, word for word from a Claude Code session. Text outside quotation marks is context added by Claude Code.*

- **On the row in "Who did what":** "Ja, beskrivelsen av arbeidet mitt stemmer."
- **The AI's role:** "Jeg synes KI har vært et nyttig verktøy i prosjektet, spesielt til å strukturere arbeidet, utarbeide dokumentasjon og effektivisere arbeidsprosessen. Samtidig har det vært utfordrende å forstå enkelte tekniske begreper og kommandoer. Derfor har jeg stilt spørsmål underveis for å forstå hva KI-en gjør, og for å beholde kontrollen over endringene."
- **Keeping control of the AI:** "sjekk git status før du kjører git pull, slik at ingen lokale endringer går tapt", and "ja, commit lokat, men ikke push".
- **The draft answers:** "Jeg synes begge utkastene er rimelige. Jeg er enig i at KI bør brukes som et hjelpemiddel, men at gruppen må kontrollere og vurdere forslagene før de godkjennes. Jeg synes også det er viktig å presisere at R31–R34 kun dekker FR-32 til FR-35."

### Elisabeth

*Added 2026-12-07, word for word from a Claude Code session; only spelling corrected, at her request. Text outside quotation marks is context added by Claude Code.*

- **On her row in "Who did what":** she asked Claude Code to rewrite it from what her logs show (2026-12-07).
- **The AI's role:**

  > «Jeg synes det har vært interessant å jobbe med KI i faget og i prosjektet. KI har bidratt til at man kan jobbe med et prosjekt som man i utgangspunktet mangler kunnskap til å kunne gjøre på egenhånd. Det har gått mye raskere enn om man skal lære seg alle programmer og fagfelt selv. KI er et svært godt verktøy til å kunne håndtere de store mengdene som må til for et slikt prosjekt, og det har spart oss for veldig mye tid. Jeg opplevde at KI ga støtte underveis med forklaringer, og at BMAD-rammeverket var til uvurderlig hjelp. Var det noe jeg lurte på underveis, var det bare å spørre KI, og man fikk god forklaring.
  >
  > Samtidig opplevde jeg at det var vanskelig å få full oversikt over prosjektet. KI tok mange avgjørelser underveis, og mengden informasjon og data som ble produsert var stor: dokumenter, regler, tester, logger etc. Det gjorde at jeg noen ganger var usikker på om jeg kunne stole på beslutninger og vurderinger, siden de ikke var direkte valgt selv og de ble litt "borte i mengden". Det var dessverre også ikke alltid like lett å forstå hva man egentlig skulle godkjenne eller vurdere underveis. Det var også litt utfordrende å holde oversikt over hva de andre i gruppen hadde gjort, eller hva "deres KI" hadde avgjort. Når flere i gruppen jobber med hver sin KI-agent, kan arbeidet og beslutninger gå i "flere retninger" uten at alle vet om det. Det kan også være utfordrende å enes helt om hvilken vei man skal gå, siden det er så mange avgjørelser som skal tas på veien, og man kanskje ikke har helt bilde av hvordan målet skal se ut, eller kanskje ikke ser for seg helt det samme målet heller.
  >
  > Feilmeldingene fra de automatiske kontrollene / CI var en annen utfordring. Det var vanskelig å forstå hvorfor de oppsto. De gikk greit å rette med KI, men det gjorde at jeg ble litt skeptisk til om jeg kunne stole på resultatene.
  >
  > Brukergrensen i Claude-abonnementet, med tokens og f.eks. 5-timersgrensen, kunne tidvis være utfordrende. Når man tar faget ved siden av jobb, må det gjerne jobbes litt i bolker, og man kan ikke sitte med det hver dag. Det var litt uheldig når slikt legger begrensninger på tiden man har til rådighet.»
