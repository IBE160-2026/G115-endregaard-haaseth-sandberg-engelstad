import { describe, expect, it } from 'vitest';
import { formatInt } from './format';
import { describeScene, OVER_LIMIT_BADGE, sceneFooter, sceneHeader } from './scene';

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
