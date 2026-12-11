import { describe, expect, it } from 'vitest';
import { formatInt } from './format';
import {
  activityCaption,
  describeScene,
  nowTag,
  OVER_LIMIT_BADGE,
  PICK_LABEL,
  type PickKind,
  pickText,
  progressSentence,
  sceneFooter,
  sceneHeader,
  VIEW,
} from './scene';

const steel7 = {
  kind: 'building',
  look: 'material',
  floors: 7,
  system: 'steel',
  footprintM2: 329,
  plotM2: 548,
  heightM: 28,
  heightLimitM: 28,
  floorsOverLimit: 0,
} as const;

describe('3D card text (story 2.4)', () => {
  it('header and footer for 7 floors steel', () => {
    expect(sceneHeader(steel7)).toBe('7 etasjer · stål · fotavtrykk 329 m²');
    expect(sceneFooter(steel7)).toBe('Høyde 28 m · grense 28 m · tomt 548 m²');
  });

  it('the text alternative names height, footprint, plot and limit', () => {
    expect(describeScene(steel7)).toBe(
      '7 etasjer i stål, 28 m høyt, fotavtrykk 329 m² på en tomt på 548 m² i et bykvartal ved en gate. Høydegrense 28 m.',
    );
  });

  it('over the limit: the text says how many floors, not just the colour', () => {
    const over = {
      ...steel7,
      floors: 8,
      system: 'cast',
      footprintM2: 288,
      plotM2: 479,
      heightM: 32,
      floorsOverLimit: 1,
    } as const;
    expect(describeScene(over)).toMatch(/1 etasje over grensen\.$/);
    expect(OVER_LIMIT_BADGE).toBe('Over grensen');
  });

  it('the empty site', () => {
    const empty = { kind: 'empty', plotM2: 2_000, heightLimitM: 28 } as const;
    expect(describeScene(empty)).toBe(
      `Tom tomt på ${formatInt(2_000)} m² i et bykvartal ved en gate. Høydegrense 28 m.`,
    );
    expect(sceneHeader(empty)).toBe('Tom tomt');
  });
});

describe('the outline before a system is chosen (story 2.14)', () => {
  const outline5 = {
    ...steel7,
    look: 'outline',
    floors: 5,
    system: 'cast',
    footprintM2: 460,
    plotM2: 767,
    heightM: 20,
  } as const;

  it('says "omriss" in the header and the text, and names no system', () => {
    expect(sceneHeader(outline5)).toBe('5 etasjer · omriss · fotavtrykk 460 m²');
    expect(describeScene(outline5)).toBe(
      'Omriss av 5 etasjer, 20 m høyt, på en tomt på 767 m² i et bykvartal ved en gate. Høydegrense 28 m.',
    );
    expect(describeScene(outline5)).not.toMatch(/betong/);
  });

  it('over the limit, the outline text still says how many floors', () => {
    const over = { ...outline5, floors: 8, heightM: 32, floorsOverLimit: 1 } as const;
    expect(describeScene(over)).toMatch(/^Omriss av 8 etasjer, 32 m høyt, .* 1 etasje over grensen.$/);
  });
});

describe('the progress sentence (story 4.10)', () => {
  const p = {
    week: 34,
    step: 'frame',
    percent: 60,
    ground: 'foundation',
    skeleton: 5,
    closed: 0,
    event: null,
  } as const;

  it('frame: "Uke 34: råbygget er 60 % ferdig, 5 av 7 etasjer reist." first, then the building', () => {
    expect(progressSentence(p, 7)).toBe('Uke 34: råbygget er 60 % ferdig, 5 av 7 etasjer reist.');
    expect(describeScene({ ...steel7, progress: p })).toBe(
      `Uke 34: råbygget er 60 % ferdig, 5 av 7 etasjer reist. ${describeScene(steel7)}`,
    );
  });

  it('one sentence for every step, in Norwegian without exclamation marks', () => {
    const lines = [
      progressSentence({ ...p, week: 0, step: 'permit', percent: 0, ground: 'none', skeleton: 0 }, 7),
      progressSentence({ ...p, step: 'ground', ground: 'pit' }, 7),
      progressSentence({ ...p, step: 'ground', ground: 'foundation' }, 7),
      progressSentence({ ...p, step: 'envelope', skeleton: 7, closed: 3 }, 7),
      progressSentence({ ...p, step: 'interior' }, 7),
      progressSentence({ ...p, step: 'handover' }, 7),
      progressSentence({ ...p, week: 53, step: 'finished', percent: 100 }, 7),
    ];
    expect(lines).toEqual([
      'Uke 0: prosjektering og tillatelse er 0 % ferdig, tomta venter på byggestart.',
      'Uke 34: grunnarbeidet er 60 % ferdig, byggegropen graves.',
      'Uke 34: grunnarbeidet er 60 % ferdig, fundamentet og grunnplata støpes.',
      'Uke 34: tett bygg er 60 % ferdig, fasaden lukker 3 av 7 etasjer.',
      'Uke 34: teknikk og innredning er 60 % ferdig, rommene får lys og innredning.',
      'Uke 34: overleveringen er 60 % ferdig, bygget gjøres klart til overlevering.',
      'Uke 53: bygget er ferdig og overlevert.',
    ]);
    for (const line of lines) expect(line).not.toContain('!');
  });

  it('waiting at an event: the building stands still, and the event is named', () => {
    expect(progressSentence({ ...p, event: 'Endringsønske fra byggherren' }, 7)).toBe(
      'Uke 34: råbygget er 60 % ferdig, 5 av 7 etasjer reist. Byggingen står stille: Endringsønske fra byggherren.',
    );
  });
});

describe('the workers on the plot (story 4.11)', () => {
  it('the progress sentence names the exact count, after the step and before an event', () => {
    const p = {
      week: 30,
      step: 'frame',
      percent: 40,
      ground: 'foundation',
      skeleton: 3,
      closed: 0,
      event: null,
    } as const;
    expect(progressSentence(p, 7, 36)).toBe(
      'Uke 30: råbygget er 40 % ferdig, 3 av 7 etasjer reist. 36 arbeidere på plassen.',
    );
    expect(progressSentence({ ...p, event: 'Vind stopper kranløft' }, 7, 24)).toBe(
      'Uke 30: råbygget er 40 % ferdig, 3 av 7 etasjer reist. 24 arbeidere på plassen. Byggingen står stille: Vind stopper kranløft.',
    );
    expect(progressSentence(p, 7)).not.toContain('arbeidere');
  });
});

describe('R1 follow-ups F3 and F4: the caption, the labels and the help (Trond, 2026-12-11)', () => {
  const frame = {
    week: 34,
    step: 'frame',
    percent: 60,
    ground: 'foundation',
    skeleton: 5,
    closed: 0,
    event: null,
  } as const;
  const none = { excavator: false, crane: false, pump: false };

  it('names the week, the part and its share, what happens, the machines and the workers', () => {
    expect(activityCaption(frame, 7, { excavator: false, crane: true, pump: true }, 36)).toEqual({
      title: 'Uke 34 · Råbygg 60 %',
      detail: '5 av 7 etasjer reist · Tårnkran og betongpumpe · 36 arbeidere',
    });
    const dig = { ...frame, step: 'ground', ground: 'pit', percent: 20, skeleton: 0 } as const;
    expect(activityCaption(dig, 7, { ...none, excavator: true }, 12)).toEqual({
      title: 'Uke 34 · Grunnarbeid 20 %',
      detail: 'Byggegropen graves · Gravemaskin · 12 arbeidere',
    });
  });

  it('says the building waits at an event instead of what happens', () => {
    expect(activityCaption({ ...frame, event: 'Vind stopper kranen' }, 7, none, 36).detail).toBe(
      'Står stille: Vind stopper kranen',
    );
  });

  it('before the start and after handover: no machines, no workers', () => {
    expect(activityCaption({ ...frame, step: 'permit', percent: 50 }, 7, none, 0)).toEqual({
      title: 'Uke 34 · Prosjektering og tillatelse 50 %',
      detail: 'Tomta venter på byggestart',
    });
    expect(activityCaption({ ...frame, step: 'finished', percent: 100 }, 7, none, 0)).toEqual({
      title: 'Uke 34 · Ferdig',
      detail: 'Bygget er overlevert.',
    });
  });

  it('a label for every part: the building and the workers from the week, the speaker by name', () => {
    const c = { progress: frame, floors: 7, workers: 36 };
    expect(pickText('building', c)).toEqual({ name: 'Bygget', does: '5 av 7 etasjer reist.' });
    expect(pickText('workers', c)).toEqual({
      name: 'Arbeidslaget',
      does: '36 arbeidere på plassen. De jobber med råbygget.',
    });
    expect(pickText('speaker', { ...c, speaker: 'Kranfører' }).name).toBe('Kranfører');
    expect(pickText('crane', c)).toEqual(PICK_LABEL.crane);
  });

  it('every text is Norwegian with no exclamation marks, and the help names the keys but never Space', () => {
    const kinds = [...Object.keys(PICK_LABEL), 'building', 'workers', 'speaker'] as PickKind[];
    const texts = kinds.flatMap(k => Object.values(pickText(k, { progress: frame, floors: 7, workers: 1 })));
    for (const t of [...texts, ...Object.values(VIEW), nowTag('frame')]) expect(t).not.toContain('!');
    expect(VIEW.help).toMatch(/pilene/);
    expect(VIEW.help).not.toMatch(/mellomrom/i);
    expect(nowTag('frame')).toBe('Nå: Råbygg');
  });
});
