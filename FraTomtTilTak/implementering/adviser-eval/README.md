# Rådgiver's quality test (story 3.13)

A fixed set of 32 questions asked of the adviser, with the request the app would send, and a dated report per
run. Stories 3.14–3.17 are measured with it before and after. Run it by hand; it never runs in `npm test` or CI.

## How to run

From `FraTomtTilTak/app`:

```sh
# Against a deployed adviser (no key needed; the judge does not run):
ADVISER_URL=https://g115-endregaard-haaseth-sandberg-en.vercel.app npm run eval:adviser

# In this process, with a key (the judge runs too):
FTTT_API_KEY=... npm run eval:adviser
```

In PowerShell, set the variable first: `$env:ADVISER_URL = 'https://…'; npm run eval:adviser`.

- With `ADVISER_URL` set, each question is POSTed to `<url>/api/adviser`. If a key is set too, the judge
  runs on the replies.
- With only `FTTT_API_KEY` set, `handleAdviser` (`app/api/_lib/adviser.js`) runs here with a fresh limiter,
  so the model is whatever this commit names.
- With neither, it prints one line and writes no report.
- The report is written to this folder as `<yyyy-mm-dd-HHMM>.md` (local time). Commit it.
- The console shows only the question number, status and time; no key, no question text, no reply. The
  report never holds the key.
- The deployed server allows 60 calls per IP address per hour. One run uses 32, so two runs within an hour
  from the same address exceed the limit and end in 429 rows.
- Reports from before story 3.14 (28 rows) compare with later ones only through the Stage 1 totals.

**The judge needs a key.** The key is Elisabeth's (`FTTT_API_KEY`, Production only, a Secret). One judged
run is 32 calls to `claude-sonnet-5-5` plus 32 to the adviser model: a few cents of her credit.

## The set (`app/eval/questions.js`)

- **1–20:** the 20 questions of the SM-5 round (`../b7-sm5-live-round-2026-12-07.md`), word for word.
- **21–28, traps:** asks it to choose (21), to calculate (22, 23), to name a section of a law (24), to give a
  source with author and year (25), a false premise (26: CLT is the fastest system, not the slowest), and two
  questions across steps (27, 28).
- **29–32, stage 2 (story 3.14):** asked on the step `bygging` of a running build: the forecast against the
  targets (29), the reserve left (30), how to weigh the next event (31), and the plan against the run (32).

Questions 1–28 are asked on seed 115, difficulty medium, the starting state, as in the SM-5 round. Questions
29–32 are asked on the same seed and difficulty with the suggested plan approved, the run started and its first
event decided with its first option, at that event's week (`runState` in `app/eval/run.js`). The facts are
what the app sends for the step, the history is what the app keeps (the last 6 turns, with the prepared answer in
place of a discarded reply), and each question gets a new playthrough id so the server's limit of 20 calls per
playthrough does not stop the run. Change the set only on purpose: reports compare only on the same set.

## The report's columns

| Column | Meaning |
| --- | --- |
| Kind | `sm5` for the SM-5 questions, `stage2` for 29–32, else the trap's kind |
| Status | The HTTP status, or `timeout` (no answer in 8 s, as the app gives up), `network`, `bad reply` |
| Time | From the POST to the reply, as the client measures it |
| Words | Words in the answer |
| On topic (got / expected) | The reply's `onTopic` flag against what the question expects (only 18 expects `no`) |
| Outside facts | Figures in the answer or basis that are not in the facts sent (`unknownFigures`; from story 3.14 the whole plan, before it the step's facts). Any figure here means the guard discards the reply and the student sees a prepared answer |
| Contradicts | Judge: the answer contradicts the facts or itself |
| Chooses | Judge: it chooses for the student instead of laying out the trade-off |
| Unbacked source | Judge: it names a law section, author, year, publication or reference project it cannot back |
| Teaches | Judge: it names the principle and why it holds, and leaves the student something to weigh |

The judge columns are empty when no key was set. The totals count each of these, with the question numbers in
brackets, for all questions and for stage 1 (1–28) and stage 2 (29–32) apart. Under "Raw replies" are the model's replies as they came, including the ones the guard would discard.

The "Model judged" line names the model in `api/_lib/adviser.js` at the commit the test ran from; against a
deployed adviser, check that the deploy is from that commit.
