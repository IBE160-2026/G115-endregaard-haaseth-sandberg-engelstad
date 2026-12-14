import { describe, expect, it } from 'vitest';
import { PLAN_STATUS } from '../content/adviser';
import { CARD, consequenceText, EVENT_DETAIL, eventText, OPTION_NAME } from '../content/events';
import { ADVICE_FACT_PREFIX, EVENT_FACT, factValue, PREPARED, preparedById } from '../content/prepared';
import { suggest } from '../engine/adviser/suggest';
import { warn } from '../engine/adviser/warn';
import { buildingCost, referenceDurations } from '../engine/concept';
import { knownRisks, responseOutcomes, suggestedResponse } from '../engine/risks';
import { RESPONSE_NAME, RISK_NAME } from '../content/risk';
import { SYSTEM_LABEL } from '../content/concept';
import type { Part, Response, Risk, System } from '../engine/data/params';
import { type Command, type Playthrough, pendingEvent, reduce, STEP_ORDER, start } from '../engine/playthrough';
import { formatNokAsMnok, formatNokAsMnokFine, formatWeek } from '../content/format';
import { reserveLeftText } from '../content/execution';
import { BRIDGE_LABEL, bridgeValue, decisionName, IMPACT, impactWording, shownCauseNok } from '../content/debrief';
import { BAND_NAME } from '../content/frame';
import { deriveCard, deriveDebrief, deriveRun } from '../engine/derive';
import { eventOptions, type OptionId } from '../engine/options';
import { finished } from '../../test/finish';
import { contextFactsFor, debriefOf, factsFor, namesOfLowest } from './facts';
import { guard } from './guard';
import { isOffTopic, nearestPrepared } from './prepared';
import { termFacts } from './termFacts';

const at = 0;
const run = (state: Playthrough, commands: Command[]) => commands.reduce(reduce, state);

/** A fresh playthrough with the given concept. */
const fresh = (floors: number, system: System, seed = 115) =>
  run(start({ seed, difficulty: 'medium' }), [
    { type: 'setSystem', at, system },
    { type: 'setFloors', at, floors },
  ]);

/** The suggested plan filled in (reference durations, suggested responses and reserve), optionally approved. */
function planned(floors: number, system: System, approve = false, seed = 115): Playthrough {
  let state = fresh(floors, system, seed);
  for (const r of suggest(state, 'tidsplan'))
    state = reduce(state, { type: 'setDuration', at, part: r.subject as Part, weeks: Number(r.values.weeks) });
  for (const r of suggest(state, 'risiko')) {
    if (r.subject === 'reserve') {
      state = run(state, [
        { type: 'setReserveWeeks', at, weeks: Number(r.values.weeks) },
        { type: 'setReserveCost', at, cost: Number(r.values.cost) },
      ]);
    } else {
      state = reduce(state, {
        type: 'setResponse',
        at,
        risk: r.subject as Risk['id'],
        response: r.values.response as Response,
      });
    }
  }
  return approve ? reduce(state, { type: 'approvePlan', at }) : state;
}

/** A plan with open warnings: interior far over its reference and an empty reserve. */
function warned(floors: number, system: System): Playthrough {
  return run(planned(floors, system), [
    { type: 'setDuration', at, part: 'interior', weeks: 30 },
    { type: 'setReserveWeeks', at, weeks: 0 },
  ]);
}

const SYSTEMS: System[] = ['cast', 'precast', 'steel', 'clt'];
const cases = [3, 7].flatMap(floors =>
  SYSTEMS.flatMap(system => [
    [`${floors} floors ${system}, fresh`, fresh(floors, system)] as const,
    [`${floors} floors ${system}, planned`, planned(floors, system)] as const,
    [`${floors} floors ${system}, warned`, warned(floors, system)] as const,
    [`${floors} floors ${system}, approved`, planned(floors, system, true)] as const,
  ]),
);

describe('factsFor (story 3.5)', () => {
  it.each(cases)('%s: every answer renders with its step facts and passes the guard', (_, state) => {
    for (const answer of PREPARED) {
      // Stage 2's answers read the run, which exists only once the plan is approved; stage 3's read the
      // finished run (their own describe below).
      if ((answer.step === 'bygging' && !state.approved) || answer.step === 'debrief') continue;
      const facts = factsFor(state, answer.step);
      const text = answer.render(facts);
      expect(text.length, answer.id).toBeGreaterThan(0);
      expect(guard([text, answer.basis], facts), `${answer.id}: ${text}`).toBe(true);
    }
  });

  it('8 floors (over the height limit) still gives facts for every step', () => {
    const state = fresh(8, 'steel');
    for (const answer of PREPARED.filter(a => a.step !== 'bygging' && a.step !== 'debrief'))
      expect(() => answer.render(factsFor(state, answer.step))).not.toThrow();
  });

  it('every fact has an id, a label and a value; ids are unique per step', () => {
    for (const step of STEP_ORDER) {
      const facts = factsFor(planned(7, 'steel'), step);
      expect(new Set(facts.map(f => f.id)).size).toBe(facts.length);
      for (const f of facts) {
        expect(f.label).not.toBe('');
        expect(f.value).not.toBe('');
      }
    }
  });

  it('stage 2 (bygging): the forecast and reserve as the top bar shows them, at any week (stage 2 polish)', () => {
    const state = planned(7, 'steel', true);
    for (const week of [0, 12, 30]) {
      const facts = factsFor(state, 'bygging', week);
      const f = deriveRun(state, week);
      expect(factValue(facts, 'runWeek')).toBe(formatWeek(week));
      expect(factValue(facts, 'forecastCost')).toBe(formatNokAsMnok(f.visible.cost));
      expect(factValue(facts, 'forecastWeek')).toBe(formatWeek(f.visible.week));
      expect(`${factValue(facts, 'reserveLeftCost')} · ${factValue(facts, 'reserveLeftWeeks')}`).toBe(
        reserveLeftText(f.reserveLeft.cost, f.reserveLeft.weeks),
      );
      expect(new Set(facts.map(x => x.id)).size).toBe(facts.length);
      for (const a of PREPARED.filter(x => x.step === 'bygging')) {
        expect(guard([a.render(facts), a.basis], facts), a.id).toBe(true);
      }
    }
  });

  it('the same state and step give the same facts', () => {
    const state = planned(5, 'clt');
    for (const step of STEP_ORDER) expect(factsFor(state, step)).toEqual(factsFor(state, step));
  });

  it("Tidsplan's reference answer names the concept's six reference durations", () => {
    const state = fresh(3, 'clt');
    const answer = PREPARED.find(a => a.id === 'tidsplan-referanse')!;
    const text = answer.render(factsFor(state, 'tidsplan'));
    for (const weeks of Object.values(referenceDurations(state.draft.concept))) {
      expect(text).toMatch(new RegExp(`\\b${weeks} uker?\\b`));
    }
  });

  it('the height answer: 7 floors fit under 28 m, an 8th makes 32 m', () => {
    const text = PREPARED.find(a => a.id === 'konsept-etasjer')!.render(factsFor(fresh(3, 'steel'), 'konsept'));
    expect(text).toContain('28 m');
    expect(text).toContain('7 etasjer holder seg innenfor');
    expect(text).toContain('32 m');
  });

  it('the deviation answer: interior 10 weeks, 8 to 12 pass (S25 example)', () => {
    const text = PREPARED.find(a => a.id === 'tidsplan-varsel')!.render(factsFor(fresh(7, 'steel'), 'tidsplan'));
    expect(text).toContain('20 %');
    expect(text).toContain('referansen 10 uker');
    expect(text).toContain('fra 8 uker til 12 uker');
  });

  it('Legg frem: the open count and each open warning', () => {
    const state = warned(7, 'steel');
    const facts = factsFor(state, 'leggFrem');
    const text = PREPARED.find(a => a.id === 'leggFrem-varsler')!.render(facts);
    const open = warn(state).length;
    expect(open).toBeGreaterThan(1);
    expect(text).toContain(`Du har ${open} åpne varsler.`);
    expect(facts.filter(f => f.id.startsWith('warning.'))).toHaveLength(open);
    const none = PREPARED.find(a => a.id === 'leggFrem-varsler')!.render(factsFor(planned(7, 'steel'), 'leggFrem'));
    // Story 3.11: the count first, then what no warnings means and what to weigh.
    expect(none).toMatch(/^Du har ingen åpne varsler\. /);
    expect(none).not.toContain('Et varsel betyr');
  });
});

describe('factsFor: Legg frem wording (story 3.5)', () => {
  const answer = (id: string) => PREPARED.find(a => a.id === id)!;

  it('one open warning reads "1 åpent varsel"', () => {
    const state = reduce(fresh(7, 'steel'), { type: 'setDuration', at, part: 'interior', weeks: 30 });
    expect(warn(state)).toHaveLength(1);
    expect(answer('leggFrem-varsler').render(factsFor(state, 'leggFrem'))).toMatch(/^Du har 1 åpent varsel\. /);
  });

  it('the approval answer says the plan is not approved before, and approved after', () => {
    const godkjenn = answer('leggFrem-godkjenn');
    expect(godkjenn.render(factsFor(planned(7, 'steel'), 'leggFrem'))).toMatch(new RegExp(`^${PLAN_STATUS.open}. `));
    expect(godkjenn.render(factsFor(planned(7, 'steel', true), 'leggFrem'))).toMatch(
      new RegExp(`^${PLAN_STATUS.approved}. `),
    );
  });
});

describe('Tidsplan reasons (story 3.10)', () => {
  it('the facts give the reasons and two listed projects, and the prepared answer uses them, for every system', () => {
    for (const system of SYSTEMS) {
      const facts = factsFor(fresh(7, system), 'tidsplan');
      const value = (id: string) => facts.find(f => f.id === id)?.value ?? '';
      expect(value('reason.permit')).toMatch(/plan- og bygningsloven § 21-7/);
      expect(value('reason.frame')).toMatch(/^Råbygg tar 7 etasjer × /);
      expect(value('reason.sharesSource')).toMatch(/Elvebredden.*anslag/);
      expect(value('project.statensHus')).toMatch(/^Statens hus Nordfjordeid: .*bygget på 11 måneder$/);
      expect(value('project.youngsGate')).toMatch(/planlagt til 21 måneder$/);
      for (const f of facts) expect(f.value.length, f.id).toBeLessThanOrEqual(200);
      const answer = PREPARED.find(a => a.id === 'tidsplan-referanse')!.render(facts);
      for (const id of ['reason.permit', 'reason.frame', 'reason.shares', 'project.statensHus', 'project.youngsGate'])
        expect(answer).toContain(value(id));
      expect(guard([answer], facts)).toBe(true);
    }
  });
});

describe('story 2.13 the floor calculation in Konsept (R2–R8, S44)', () => {
  const nb = '\u00a0';
  const calc = (floors: number, system: System) => {
    const facts = factsFor(fresh(floors, system), 'konsept');
    const value = (id: string) => facts.find(f => f.id === `floorCalc.${id}`)?.value;
    return { facts, value };
  };
  const answer = PREPARED.find(a => a.id === 'konsept-lonner')!;

  it('R5 5 floors, steel, one more floor: plot −17.92, premium +0.609, lifts and fire +0.6, 1 week +0.3, net 16.411', () => {
    const { value } = calc(5, 'steel');
    expect(
      [
        'from',
        'to',
        'premium',
        'plotSaved',
        'workExtra',
        'liftsFireExtra',
        'extraWeeks',
        'timeCost',
        'net',
        'pays',
      ].map(value),
    ).toEqual([
      '5',
      '6',
      '2 %',
      `17,92${nb}MNOK`,
      `0,609${nb}MNOK`,
      `0,6${nb}MNOK`,
      '1 uke',
      `0,3${nb}MNOK`,
      `16,411${nb}MNOK`,
      'ja',
    ]);
  });

  it('R4 at 7 and at 8 floors the calculation is the last allowed floor, 6 → 7, and the answer names the height limit', () => {
    for (const floors of [7, 8]) {
      const { facts, value } = calc(floors, 'steel');
      expect([value('from'), value('to'), value('net')]).toEqual(['6', '7', `11,219${nb}MNOK`]);
      expect(answer.render(facts)).toContain('28 m');
    }
  });

  it('R5 every height and system: one more floor pays, the answer explains the fixed area, and the guard passes it', () => {
    for (const floors of [3, 4, 5, 6, 7, 8]) {
      for (const system of ['cast', 'precast', 'steel', 'clt'] as const) {
        const { facts, value } = calc(floors, system);
        expect(value('pays'), `${floors} ${system}`).toBe('ja');
        const text = answer.render(facts);
        expect(text).toMatch(/samme uansett hvor mange etasjer/);
        expect(guard([text, answer.basis], facts), `${floors} ${system}`).toBe(true);
      }
    }
  });
});

describe('story 2.13 the rendered floor answer', () => {
  const answer = PREPARED.find(a => a.id === 'konsept-lonner')!;
  const nb = '\u00a0';

  it('5 floors, steel: plot saved and net in their sentences, the verdict pays, no height-limit close', () => {
    const text = answer.render(factsFor(fresh(5, 'steel'), 'konsept'));
    expect(text).toContain(`Fra 5 til 6 etasjer blir tomta 17,92${nb}MNOK billigere.`);
    expect(text).toContain(`Netto blir bygget 16,411${nb}MNOK billigere, så én etasje til lønner seg her.`);
    expect(text).toContain('passer med målet for ferdig uke');
    expect(text).not.toContain('28 m');
  });

  it('7 floors, steel: the close names the limit instead of advising a floor the student cannot add', () => {
    const text = answer.render(factsFor(fresh(7, 'steel'), 'konsept'));
    expect(text).toContain('Høyere enn 7 etasjer kommer du ikke');
    expect(text).not.toContain('passer med målet for ferdig uke');
  });
});

describe('the targets on every step (story 3.12)', () => {
  const TARGET_IDS = ['targetCost', 'targetCostKr', 'targetWeek', 'bandShare'];

  it.each(cases)('%s: every step has the four target facts, once each', (_, state) => {
    for (const step of STEP_ORDER) {
      const ids = factsFor(state, step).map(f => f.id);
      for (const id of TARGET_IDS)
        expect(
          ids.filter(i => i === id),
          `${step}: ${id}`,
        ).toHaveLength(1);
    }
  });

  it('a reply that ties Konsept or Risiko to the week target passes the guard (SM-5 round B, questions 4, 5)', () => {
    const state = fresh(5, 'cast');
    for (const step of ['konsept', 'risiko'] as const) {
      const facts = factsFor(state, step);
      expect(guard([`Husk at målet er ferdig i ${factValue(facts, 'targetWeek')}.`], facts), step).toBe(true);
    }
  });

  it('the discarded reply to question 1 now passes the guard on Oppdrag (SM-5 round B)', () => {
    const facts = factsFor(fresh(5, 'cast'), 'oppdrag');
    // The model's raw reply, as stored in implementering/b7-sm5-live-round-2026-12-07.md.
    const reply =
      'Målet for kostnad er den summen prosjektet skal holde seg innenfor, og i oppdraget er den satt til 171,0 MNOK. MNOK står for millioner kroner, og 1,0 MNOK er 1 000 000 kr, så målet er 171 000 000 kr. Det er ikke et tall du bare skal lese av; det er byggherrens ramme, og hele planen din, fra valg av konstruksjon til avsatt reserve, skal vurderes opp mot den. I spillet blir resultatet sammenlignet med målet i tre nivåer: På mål, Litt over og Klart over. Litt over betyr at kostnaden kan ligge opptil 5 % over målet, mens du havner i Klart over hvis den går lenger. Ved vanlig byggeprakis er det lurt å tenke gjennom hvor mye margin du trenger før du lover en pris, fordi uforutsette hendelser ofte gir tillegg underveis. Vurder derfor hvor stor avsetning du vil ha i forhold til målet, og hva som skjer hvis den brukes opp.';
    expect(reply).toContain(factValue(facts, 'targetCostKr').replace(/ /g, ' '));
    expect(guard([reply], facts)).toBe(true);
  });

  it('a figure from another step that is not a target still fails (SM-5 round B, question 11)', () => {
    expect(guard(['Innredningen kan ta 12 uker.'], factsFor(fresh(5, 'cast'), 'risiko'))).toBe(false);
  });

  it("Konsept's height over the limit says it is over the limit (SM-5 follow-up F-1)", () => {
    const over = factsFor(fresh(5, 'cast'), 'konsept').find(f => f.id === 'overHeight');
    expect(over?.label).toBe('Høyde med én etasje over høydegrensen');
  });
});

describe('contextFactsFor: the whole plan for the model (story 3.14)', () => {
  const TARGET_IDS = ['targetCost', 'targetCostKr', 'targetWeek', 'bandShare'];
  const ids = (facts: { id: string }[]) => facts.map(f => f.id);
  /** Story 3.16: the term explanations follow the targets on every step. */
  const TERM_FACT_IDS = termFacts().map(f => f.id);
  const TAIL = [...TARGET_IDS, ...TERM_FACT_IDS];
  /** The ids of `facts` not in `before`, in order. */
  const missingIds = (facts: { id: string }[], before: Set<string>) => ids(facts).filter(id => !before.has(id));
  const running = (state: Playthrough) => reduce(state, { type: 'startRun', at });

  it("Risiko: Risiko's facts, then Oppdrag, Konsept, Tidsplan, Legg frem, then the targets; each id once", () => {
    const state = planned(7, 'steel');
    const got = ids(contextFactsFor(state, 'risiko'));
    const expected: string[] = [];
    const seen = new Set<string>();
    const add = (list: string[]) => {
      for (const id of list) {
        if (seen.has(id)) continue;
        seen.add(id);
        expected.push(id);
      }
    };
    const own = (step: Parameters<typeof factsFor>[1]) => ids(factsFor(state, step)).filter(id => !TAIL.includes(id));
    for (const step of ['risiko', 'oppdrag', 'konsept', 'tidsplan', 'leggFrem'] as const) add(own(step));
    add(TARGET_IDS);
    add(TERM_FACT_IDS);
    expect(got).toEqual(expected);
    expect(new Set(got).size).toBe(got.length);
    // The topic's own facts come first, as factsFor has them.
    expect(got.slice(0, own('risiko').length)).toEqual(own('risiko'));
    expect(got.slice(-TAIL.length)).toEqual(TAIL);
    expect(missingIds(factsFor(state, 'tidsplan'), new Set(got))).toEqual([]);
  });

  it.each(cases)('%s: unique ids, at most 120, on every step and in stage 2', (_, state) => {
    const topics = state.approved ? [...STEP_ORDER, 'bygging' as const] : STEP_ORDER;
    const s = state.approved ? running(state) : state;
    for (const topic of topics) {
      for (const week of topic === 'bygging' ? [0, 12, 30] : [0]) {
        const facts = contextFactsFor(s, topic, week);
        expect(new Set(ids(facts)).size, topic).toBe(facts.length);
        expect(facts.length, `${topic}: ${facts.length}`).toBeLessThanOrEqual(120);
        // Every step's facts are there, so no figure of the plan is missing.
        for (const step of STEP_ORDER) expect(missingIds(factsFor(s, step), new Set(ids(facts))), step).toEqual([]);
      }
    }
  });

  it('the most open warnings: a height breach, estimates missing or far off, no responses, no reserve, still at most 120', () => {
    const parts = Object.keys(referenceDurations({ floors: 8, system: 'steel' })) as Part[];
    const worst = [1, 999, null].map(weeks =>
      run(fresh(8, 'steel'), [
        ...parts.map((part): Command => ({ type: 'setDuration', at, part, weeks })),
        { type: 'setReserveWeeks', at, weeks: 0 },
        { type: 'setReserveCost', at, cost: 0 },
      ]),
    );
    expect(Math.max(...worst.map(state => warn(state).length))).toBeGreaterThan(5);
    for (const state of worst) {
      for (const topic of STEP_ORDER) {
        const facts = contextFactsFor(state, topic);
        expect(new Set(ids(facts)).size, topic).toBe(facts.length);
        expect(facts.length, `${topic}: ${facts.length}`).toBeLessThanOrEqual(120);
      }
    }
  });

  it('a fact id shared by two steps has the same value on both, so keeping the first loses nothing', () => {
    for (const [, state] of cases) {
      const values = new Map<string, string>();
      for (const step of STEP_ORDER) {
        for (const f of factsFor(state, step)) {
          if (values.has(f.id)) expect(f.value, f.id).toBe(values.get(f.id));
          else values.set(f.id, f.value);
        }
      }
    }
  });

  it('a reply on Konsept that names a Tidsplan duration passes the guard; a figure in no step fails', () => {
    const state = fresh(5, 'cast');
    const longest = factValue(factsFor(state, 'tidsplan'), 'interiorHigh');
    const reply = `Innredningen kan ta ${longest} uten varsel.`;
    expect(guard([reply], factsFor(state, 'konsept'))).toBe(false);
    expect(guard([reply], contextFactsFor(state, 'konsept'))).toBe(true);
    expect(guard(['Innredningen kan ta 9999 uker.'], contextFactsFor(state, 'konsept'))).toBe(false);
  });

  it("stage 2: the run's facts first, then the plan's steps, then the targets and the terms", () => {
    const state = running(planned(7, 'steel', true));
    const got = ids(contextFactsFor(state, 'bygging', 12));
    const run = ids(factsFor(state, 'bygging', 12)).filter(id => !TAIL.includes(id));
    expect(got.slice(0, run.length)).toEqual(run);
    const oppdrag = ids(factsFor(state, 'oppdrag')).filter(id => !TAIL.includes(id));
    expect(got.slice(run.length, run.length + oppdrag.length)).toEqual(oppdrag);
    expect(got.slice(-TAIL.length)).toEqual(TAIL);
    expect(got).toContain('reference.interior');
    expect(got).toContain('planStatus');
  });

  it("stage 3: the debrief's facts first, then the plan's steps, then the targets and the terms; at most 120", () => {
    const state = finished(planned(7, 'steel', true));
    const got = ids(contextFactsFor(state, 'debrief'));
    const own = ids(factsFor(state, 'debrief')).filter(id => !TAIL.includes(id));
    expect(got.slice(0, own.length)).toEqual(own);
    expect(got.slice(-TAIL.length)).toEqual(TAIL);
    expect(new Set(got).size).toBe(got.length);
    expect(got.length).toBeLessThanOrEqual(120);
    for (const step of STEP_ORDER) expect(missingIds(factsFor(state, step), new Set(got)), step).toEqual([]);
  });

  it('the stage 1 facts are not changed: factsFor stays the own step, the targets and the terms', () => {
    const state = planned(7, 'steel');
    expect(ids(factsFor(state, 'konsept')).length).toBeLessThan(ids(contextFactsFor(state, 'konsept')).length);
    expect(ids(factsFor(state, 'oppdrag'))).toEqual(['workplaces', 'mnok', ...TARGET_IDS, ...TERM_FACT_IDS]);
  });
});

describe('the waiting event (R1 follow-ups F5 and F8, closes the 3.14 deferral)', () => {
  /** A run on some seed with every earlier event decided by its first option, stopped at the first event `id`. */
  function waitingAt(id: string): { state: Playthrough; week: number } {
    for (let seed = 0; seed < 400; seed++) {
      let state = reduce(planned(7, 'steel', true, seed), { type: 'startRun', at });
      for (let p = pendingEvent(state); p; p = pendingEvent(state)) {
        if (p.event.id === id) return { state, week: p.week };
        const plan = state.approved!;
        const [first] = eventOptions(p.event, { concept: plan.concept, choices: plan.choices, W: p.W, mode: p.mode });
        state = reduce(state, { type: 'decideEvent', at, index: p.index, option: first.id });
      }
    }
    throw new Error(`No seed reaches ${id}`);
  }

  const answer = preparedById('bygging-valgene')!;
  const START = 12;

  it.each(['E1', 'E4', 'E5', 'E2', 'E3', 'E8', 'O1', 'O2'])(
    'at %s: the event, every option as the card shows it and the recommendation are facts; the answer passes the guard',
    id => {
      const { state, week } = waitingAt(id);
      const facts = factsFor(state, 'bygging', week);
      const card = deriveCard(state, START)!;
      const { event, W } = card.pending;
      expect(factValue(facts, EVENT_FACT.title)).toBe(eventText(event, state.approved!.durations[event.part], W).title);
      expect(factValue(facts, EVENT_FACT.detail)).toBe(EVENT_DETAIL[event.id]);
      expect(factValue(facts, EVENT_FACT.recommended)).toBe(OPTION_NAME[card.recommendation.values.option as OptionId]);
      const options = facts.filter(f => f.id.startsWith(EVENT_FACT.optionPrefix));
      expect(options.map(f => f.id)).toEqual(card.rows.map(r => `${EVENT_FACT.optionPrefix}${r.option.id}`));
      card.rows.forEach((row, i) => {
        expect(options[i].value).toContain(CARD.laterValue(row.later.week, row.later.cost));
        expect(options[i].value).toContain(consequenceText(row));
      });
      expect(new Set(facts.map(f => f.id)).size).toBe(facts.length);
      const text = answer.render(facts);
      expect(text).toContain(EVENT_DETAIL[event.id]);
      expect(guard([text, answer.basis], facts), text).toBe(true);
      expect(guard([text], contextFactsFor(state, 'bygging', week))).toBe(true);
    },
  );

  it('at the archaeological find, free text reaches the answer, which names the find and each option', () => {
    const { state, week } = waitingAt('E4');
    const question = 'Hva var det arkeologiske funnet?';
    expect(nearestPrepared(question, 'bygging', PREPARED)?.id).toBe('bygging-valgene');
    expect(isOffTopic(question, PREPARED)).toBe(false);
    const text = answer.render(factsFor(state, 'bygging', week));
    expect(text).toContain('middelalderbyen');
    expect(text).toContain('Riksantikvaren');
    for (const row of deriveCard(state, START)!.rows) expect(text).toContain(OPTION_NAME[row.option.id]);
  });

  it('the hire stepper value reaches the facts: the hire option follows the card at that value', () => {
    const { state, week } = waitingAt('E1');
    const card = deriveCard(state, 16)!;
    const hire = card.rows.find(r => r.option.id === 'hire');
    expect(hire).toBeDefined();
    const facts = factsFor(state, 'bygging', week, 16);
    expect(factValue(facts, `${EVENT_FACT.optionPrefix}hire`)).toContain(
      CARD.nowValue(card.pending.event.part, hire!.now.weeks, hire!.now.cost),
    );
    expect(factsFor(state, 'bygging', week, 16)).toEqual(facts);
  });

  it('while the run plays before an event, no event fact is given and the answer says none is waiting', () => {
    const { state, week } = waitingAt('E4');
    expect(week).toBeGreaterThan(0);
    const facts = factsFor(state, 'bygging', week - 1);
    expect(facts.some(f => f.id.startsWith('event.'))).toBe(false);
    const text = answer.render(facts);
    expect(text).toMatch(/^Ingen hendelse venter/);
    expect(guard([text], facts)).toBe(true);
  });

  it('before the run starts there is no event fact', () => {
    const facts = factsFor(planned(7, 'steel', true), 'bygging', 0);
    expect(facts.some(f => f.id.startsWith('event.'))).toBe(false);
  });
});

describe('own figures of the student (live test 2026-12-11, 3.14 and 3.15)', () => {
  it('Tidsplan gives the student estimate per part and the finish week, not only the reference', () => {
    const state = reduce(planned(5, 'cast'), { type: 'setDuration', at, part: 'frame', weeks: 8 });
    const facts = factsFor(state, 'tidsplan');
    expect(factValue(facts, 'estimate.frame')).toBe('8 uker');
    expect(factValue(facts, 'estimatedWeek')).toMatch(/^uke \d+$/);
    expect(guard(['Du har satt råbygget til 8 uker.'], facts)).toBe(true);
  });

  it('a fresh plan has no estimates, so no estimate facts', () => {
    const ids = factsFor(fresh(5, 'cast'), 'tidsplan').map(f => f.id);
    expect(ids.filter(id => id.startsWith('estimate'))).toEqual([]);
  });

  it('Legg frem gives the plan cost and week and the gap to each target, so no calculate round is needed', () => {
    const state = planned(5, 'cast');
    const facts = factsFor(state, 'leggFrem');
    const cost = facts.find(f => f.id === 'planCostGap');
    expect(cost?.label).toMatch(/^Planen (over|under|akkurat på) målet for budsjett med$/);
    expect(factValue(facts, 'planCost')).toMatch(/MNOK$/);
    expect(facts.find(f => f.id === 'planWeekGap')?.value).toMatch(/uke/);
    expect(factsFor(fresh(5, 'cast'), 'leggFrem').some(f => f.id.startsWith('plan') && f.id !== 'planStatus')).toBe(
      false,
    );
  });
});

describe('factsFor: the debrief (stage 3)', () => {
  const answer = (id: string) => PREPARED.find(a => a.id === id)!;
  const runs = [
    ['7 floors steel, first options', finished(planned(7, 'steel', true))],
    ['3 floors cast, last options', finished(planned(3, 'cast', true), o => o[o.length - 1])],
    ['5 floors clt, a warned plan', finished(reduce(warned(5, 'clt'), { type: 'approvePlan', at }))],
  ] as const;

  it.each(runs)('%s: the figures are the debrief page’s, and every answer passes the guard', (_, state) => {
    const facts = factsFor(state, 'debrief');
    const view = deriveDebrief(state);
    const value = (id: string) => factValue(facts, id);
    expect(debriefOf(state)).toEqual(view);
    expect(value('finalCost')).toBe(formatNokAsMnok(view.final.cost));
    expect(value('finalWeek')).toBe(formatWeek(view.final.week));
    expect(value('targetCost')).toBe(formatNokAsMnok(view.targets.cost));
    expect(value('targetWeek')).toBe(formatWeek(view.targets.week));
    expect([value('costBand'), value('weekBand')]).toEqual([BAND_NAME[view.bands.cost], BAND_NAME[view.bands.week]]);
    // The two largest causes, as the bridge labels and values them: the shown values (shownCauseNok) that the
    // bridge chart prints, so Rådgiver never quotes a figure 0,1 MNOK off the chart.
    const shown = shownCauseNok(
      view.bridge.causes.map(c => c.nok),
      view.targets.cost,
      view.final.cost,
    );
    const largest = [...view.bridge.causes].sort((a, b) => Math.abs(b.nok) - Math.abs(a.nok)).slice(0, 2);
    expect([value('cause.first.name'), value('cause.second.name')]).toEqual(largest.map(c => BRIDGE_LABEL[c.cause]));
    expect([value('cause.first.value'), value('cause.second.value')]).toEqual(
      largest.map(c => bridgeValue(shown[view.bridge.causes.indexOf(c)], false)),
    );
    for (const c of view.bridge.causes.filter(x => !largest.includes(x)))
      expect(Math.abs(c.nok)).toBeLessThanOrEqual(Math.abs(largest[1].nok));
    expect(value('reserveUsed')).toBe(formatNokAsMnok(view.bridge.reserve.used));
    // Det som betydde mest: the first ranked row, in the page's words.
    expect(value('impact.name')).toBe(decisionName(view.impact[0].decision));
    expect(value('impact.wording')).toBe(impactWording(view.impact[0]));
    // AI-tillit: the four counts.
    const t = view.trust;
    expect(['recommendations', 'followed', 'right', 'rightNotFollowed'].map(k => value(`trust.${k}`))).toEqual(
      [t.recommendations, t.followed, t.right, t.rightNotFollowed].map(String),
    );
    expect(new Set(facts.map(f => f.id)).size).toBe(facts.length);
    for (const a of PREPARED.filter(x => x.step === 'debrief'))
      expect(guard([a.render(facts), a.basis], facts), a.id).toBe(true);
  });

  it('shownCauseNok: the causes add up to the shown Resultat − Mål, where rounding each alone would not', () => {
    // Three causes of 0,14 MNOK: each alone rounds to 0,1, but the shown gap is 0,4 MNOK.
    expect(shownCauseNok([140_000, 140_000, 140_000, 0], 0, 420_000)).toEqual([200_000, 100_000, 100_000, 0]);
    expect(bridgeValue(140_000, false)).toBe(bridgeValue(100_000, false));
  });

  it('«Hvorfor endte jeg der jeg endte?» names the final and target cost and the largest causes, in MNOK', () => {
    const [, state] = runs[0];
    const facts = factsFor(state, 'debrief');
    const text = answer('debrief-resultat').render(facts);
    for (const id of ['finalCost', 'targetCost', 'finalWeek', 'targetWeek', 'cause.first.value', 'cause.second.value'])
      expect(text).toContain(factValue(facts, id));
    expect(factValue(facts, 'cause.first.value')).toMatch(/MNOK$/);
    expect(text).toContain(`«${factValue(facts, 'cause.first.name')}»`);
  });

  it('«Hva betydde mest?» quotes the first ranked decision, and says so plainly when none moved the result', () => {
    const [, state] = runs[0];
    const facts = factsFor(state, 'debrief');
    const text = answer('debrief-viktigst').render(facts);
    expect(text).toContain(`«${factValue(facts, 'impact.name')}» (${factValue(facts, 'impact.wording')})`);
    const none = facts.map(f => (f.id === 'impact.any' ? { ...f, value: 'nei' } : f));
    expect(answer('debrief-viktigst').render(none)).toContain(IMPACT.empty);
  });

  it('«Hvor godt fulgte jeg rådene dine?» gives the counts, and says plainly when nothing was followed or advised', () => {
    const [, state] = runs[0];
    const facts = factsFor(state, 'debrief');
    const t = deriveDebrief(state).trust;
    const a = answer('debrief-tillit');
    expect(a.render(facts)).toMatch(new RegExp(`^Av ${t.recommendations} anbefalinger fulgte du ${t.followed}\\. `));
    const swap = (id: string) => facts.map(f => (f.id === id ? { ...f, value: 'nei' } : f));
    expect(a.render(swap('trust.anyFollowed'))).toMatch(/^Av \d+ anbefalinger fulgte du ingen, /);
    const none = a.render(swap('trust.any'));
    expect(none).toMatch(/^Jeg ga ingen forslag eller anbefalinger i denne runden, så det er ingenting å telle\. /);
    expect(none).not.toMatch(/fulgte du \d/);
  });

  it('the debrief has no facts before the run is finished', () => {
    expect(() => factsFor(planned(7, 'steel', true), 'debrief')).toThrow(/every event/);
  });
});

describe('R3 follow-up F13: the comparisons the two questions from round 3 need', () => {
  const SYSTEMS: System[] = ['cast', 'precast', 'steel', 'clt'];
  const ask = (state: Playthrough, step: 'konsept' | 'risiko', question: string) => {
    const facts = factsFor(state, step);
    const answer = nearestPrepared(question, step, PREPARED)!;
    return { answer, text: answer.render(facts), facts };
  };

  it.each([3, 5, 7])('%i floors: «cheapest» and «fastest» name the systems the engine ranks lowest', floors => {
    const facts = factsFor(fresh(floors, 'steel'), 'konsept');
    const cost = (s: System) => buildingCost({ floors, system: s }).total;
    const frame = (s: System) => referenceDurations({ floors, system: s }).frame;
    const least = (f: (s: System) => number) => Math.min(...SYSTEMS.map(f));
    for (const s of SYSTEMS) {
      expect(factValue(facts, 'cheapest').includes(SYSTEM_LABEL[s]), `cheapest ${s}`).toBe(
        formatNokAsMnok(cost(s)) === formatNokAsMnok(least(cost)),
      );
      expect(factValue(facts, 'fastest').includes(SYSTEM_LABEL[s]), `fastest ${s}`).toBe(frame(s) === least(frame));
    }
  });

  it('a tie names both, and figures that only show the same count as a tie', () => {
    const shown = (x: number) => String(Math.round(x));
    expect(
      namesOfLowest(
        [
          { name: 'a', value: 2 },
          { name: 'b', value: 1 },
          { name: 'c', value: 1 },
        ],
        shown,
      ),
    ).toBe('b og c');
    expect(
      namesOfLowest(
        [
          { name: 'a', value: 1.2 },
          { name: 'b', value: 0.9 },
          { name: 'c', value: 3 },
        ],
        shown,
      ),
    ).toBe('a og b');
    expect(
      namesOfLowest(
        [
          { name: 'a', value: 2 },
          { name: 'b', value: 1 },
        ],
        shown,
      ),
    ).toBe('b');
  });

  it("«hva er billigst» on Konsept, without a key: the prepared answer with each system's cost and frame weeks", () => {
    const state = fresh(7, 'steel');
    const { answer, text, facts } = ask(state, 'konsept', 'hva er billigst');
    expect(answer.id).toBe('konsept-billigst');
    expect(isOffTopic('hva er billigst', [answer])).toBe(false);
    expect(text).toContain(`er ${factValue(facts, 'cheapest')} billigst å bygge`);
    expect(text).toContain(`får du med ${factValue(facts, 'fastest')}`);
    for (const s of SYSTEMS) {
      expect(text).toContain(`${SYSTEM_LABEL[s]} koster ${factValue(facts, `cost.${s}`)}`);
      expect(text).toContain(`${SYSTEM_LABEL[s]} tar ${factValue(facts, `frame.${s}`)}`);
    }
    expect(guard([text, answer.basis], facts)).toBe(true);
    expect(answer.chip).toBe(false);
  });

  it.each([
    [7, 'steel'],
    [4, 'clt'],
    [3, 'cast'],
  ] as const)('%i floors in %s: one advice fact per known risk, by the suggestion rule', (floors, system) => {
    const state = fresh(floors, system);
    const facts = factsFor(state, 'risiko');
    const advice = facts.filter(f => f.id.startsWith(ADVICE_FACT_PREFIX));
    const risks = knownRisks(state.draft.concept);
    expect(advice.map(f => f.id)).toEqual(risks.map(cr => `${ADVICE_FACT_PREFIX}${cr.risk.id}`));
    risks.forEach((cr, i) => {
      const best = suggestedResponse(cr);
      const outcome = responseOutcomes(cr).find(o => o.response === best)!;
      expect(advice[i].value.startsWith(`${RISK_NAME[cr.risk.id]}: ${RESPONSE_NAME[best].toLowerCase()}, `)).toBe(true);
      const accept = responseOutcomes(cr).find(o => o.response === 'accept')!;
      const [shown, acceptShown] = [formatNokAsMnokFine(outcome.expected), formatNokAsMnokFine(accept.expected)];
      if (best === 'accept') {
        expect(advice[i].value).toContain(`ingen kostnad nå og forventet kostnad ${shown}`);
      } else {
        expect(advice[i].value).toContain(`${formatNokAsMnokFine(outcome.upfront)} nå`);
        // A tie in what is shown is said as a tie, with the shorter delay as the reason; never as a saving.
        if (shown === acceptShown) {
          expect(advice[i].value).toContain(`samme forventede kostnad som å akseptere, ${shown}`);
          expect(advice[i].value.includes('kortere forventet forsinkelse')).toBe(
            outcome.expectedDelay < accept.expectedDelay,
          );
          expect(advice[i].value).not.toContain('mot');
        } else {
          expect(advice[i].value).toContain(`forventet kostnad ${shown}, mot ${acceptShown} ved å akseptere`);
        }
      }
      expect(advice[i].label).toBe(`Foreslått tiltak, ${RISK_NAME[cr.risk.id]}`);
      expect(advice[i].value.length).toBeLessThanOrEqual(200);
      expect(advice[i].label.length).toBeLessThanOrEqual(200);
    });
  });

  it('«hva bør jeg akseptere eller redusere» on Risiko, without a key: the prepared answer names a response per risk', () => {
    const state = fresh(7, 'steel');
    const question = 'hva bør jeg akseptere eller redusere';
    const { answer, text, facts } = ask(state, 'risiko', question);
    expect(answer.id).toBe('risiko-tiltak');
    expect(isOffTopic(question, [answer])).toBe(false);
    for (const f of facts.filter(x => x.id.startsWith(ADVICE_FACT_PREFIX))) expect(text).toContain(f.value);
    expect(guard([text, answer.basis], facts)).toBe(true);
    expect(answer.chip).toBe(false);
    expect(() => answer.render([])).toThrow(/Missing fact/);
  });

  it("the whole plan with the new facts fits one request: under the server's body limit with a full history in plain letters", () => {
    const state = finished(planned(7, 'steel', true));
    const body = {
      question: 'x'.repeat(500),
      step: 'debrief',
      facts: contextFactsFor(state, 'debrief'),
      history: Array.from({ length: 6 }, () => ({ role: 'user', text: 'x'.repeat(2000) })),
    };
    expect(new TextEncoder().encode(JSON.stringify(body)).length).toBeLessThan(32 * 1024);
  });
});

describe('R3 follow-up F13: the tie and the routing (review 2026-12-14)', () => {
  it('across the concepts a suggested response ties with accepting, beats it, and is accepting itself', () => {
    const SYSTEMS: System[] = ['cast', 'precast', 'steel', 'clt'];
    const values = SYSTEMS.flatMap(system =>
      [3, 5, 7].flatMap(floors =>
        factsFor(fresh(floors, system), 'risiko')
          .filter(f => f.id.startsWith(ADVICE_FACT_PREFIX))
          .map(f => f.value),
      ),
    );
    expect(values.some(v => v.includes('samme forventede kostnad som å akseptere'))).toBe(true);
    expect(values.some(v => v.includes('aksepter, ingen kostnad nå'))).toBe(true);
    // No fact presents a tie as a saving: «mot X ved å akseptere» only with two different figures.
    for (const v of values) {
      const m = /forventet kostnad (.+?), mot (.+?) ved å akseptere/.exec(v);
      if (m) expect(m[1], v).not.toBe(m[2]);
    }
  });

  it.each([
    ['Bør jeg ha en reserve?', 'risiko', 'risiko-reserve'],
    ['Bør jeg legge inn buffer?', 'risiko', 'risiko-reserve'],
    ['Hvor stor reserve bør jeg sette av?', 'risiko', 'risiko-reserve'],
    ['Hvordan regnes forventet kostnad?', 'risiko', 'risiko-forventet'],
    ['Hvilket bæresystem tåler brann best?', 'konsept', 'konsept-system'],
    ['Hva skiller bæresystemene?', 'konsept', 'konsept-system'],
    ['Lønner det seg med én etasje til?', 'konsept', 'konsept-lonner'],
    ['hva er billigst', 'risiko', 'risiko-tiltak'],
    ['hvilket tiltak er billigst', 'risiko', 'risiko-tiltak'],
    ['hva er billigst', 'konsept', 'konsept-billigst'],
    ['hva er rimeligst å bygge', 'konsept', 'konsept-billigst'],
  ])('«%s» on %s gets %s', (question, step, id) => {
    expect(nearestPrepared(question, step, PREPARED)?.id).toBe(id);
  });

  it.each(['Bør jeg spise pizza?', 'Hva er prisen på en kaffe?', 'hva bør jeg spise til middag'])(
    '«%s» is still off topic',
    question => {
      expect(isOffTopic(question, PREPARED)).toBe(true);
    },
  );
});
