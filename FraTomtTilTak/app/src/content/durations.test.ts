import { describe, expect, it } from 'vitest';
import { PARTS, referenceDurations } from '../engine/concept';
import type { System } from '../engine/data/params';
import { references, scheduleSource } from '../engine/data/references';
import { formatInt } from './format';
import {
  durationReasons,
  estimateFloor,
  monthsOf,
  PERMIT_LAW,
  projectLine,
  scheduleSourceShort,
  scheduleSourceText,
  shortReason,
} from './durations';

const NBSP = String.fromCharCode(0xa0);
const SYSTEMS: readonly System[] = ['cast', 'precast', 'steel', 'clt'];
const FLOORS = [3, 4, 5, 6, 7, 8];
const reasons = (floors: number, system: System) =>
  durationReasons(floors, system, referenceDurations({ floors, system }));

describe('duration reasons (story 3.10)', () => {
  it('design and permit: the statutory 12-week processing time', () => {
    expect(reasons(7, 'steel').permit).toBe(
      `Prosjektering og tillatelse tar 12 uker: det er kommunens lovfestede frist for å behandle en søknad om rammetillatelse (${PERMIT_LAW}).`,
    );
  });

  it('frame: floors × weeks per floor for the system, an estimate, with the source the R9 warning cites (B1)', () => {
    expect(reasons(7, 'steel').frame).toBe(
      `Råbygg tar 7 etasjer × 1,2 uker = 8 uker: Elvebredden i Kongsvinger, stål og hulldekker, brukte om lag 3 uker per etasje på om lag 1${NBSP}400 m² (Byggeindustrien 2025); tallet er et anslag.`,
    );
    expect(reasons(7, 'precast').frame).toMatch(
      /: Elvebredden i Kongsvinger, .*\(Byggeindustrien 2025\); tallet er et anslag\.$/,
    );
    expect(reasons(5, 'cast').frame).toBe(
      'Råbygg tar 5 etasjer × 2,0 uker = 10 uker: plasstøpte betongrammer tar typisk om lag dobbelt så lang tid som massivtre (TU 2015); tallet er et anslag.',
    );
    expect(reasons(4, 'clt').frame).toMatch(/Valle Wood i Oslo.*lenger tid enn planlagt.*anslag/);
  });

  it('the four shares of the 52-week reference period, from one project, Elvebredden', () => {
    const r = reasons(7, 'steel');
    expect(r.shares).toBe(
      'Grunnarbeid 13 uker (25 %), tett bygg 10 uker (20 %), teknikk og innredning 10 uker (20 %) og overlevering 5 uker (10 %) er andeler av en referansebyggetid på 52 uker.',
    );
    expect(r.sharesSource).toBe('Fordelingen er fra ett prosjekt, Elvebredden i Kongsvinger, så den er et anslag.');
  });

  it('every reason fits one fact sent to the model (200 characters), for every concept', () => {
    for (const s of SYSTEMS)
      for (const f of FLOORS)
        for (const text of Object.values(reasons(f, s))) expect(text.length, text).toBeLessThanOrEqual(200);
  });

  it('R1 F1: the permit floor says why a value below 12 weeks is refused; the other parts have no floor note', () => {
    expect(estimateFloor('permit')).toBe(
      'Prosjektering og tillatelse må ha minst 12 uker i planen: kommunen har inntil 12 uker til å behandle søknaden om rammetillatelse (plan- og bygningsloven § 21-7), og planen må regne med at hele fristen kan bli brukt.',
    );
    for (const part of PARTS.filter(p => p !== 'permit')) expect(estimateFloor(part)).toBe('');
    // Keep Trond's F1 voice (EXPERIENCE.md): facts, no "urealistisk", no exclamation marks.
    expect(estimateFloor('permit')).not.toMatch(/urealistisk|!/i);
  });

  it('playtest 2026-12-11: the refused value is quoted first, since the field shows the kept one again', () => {
    expect(estimateFloor('permit', 5)).toBe(`Du skrev 5. ${estimateFloor('permit')}`);
    expect(estimateFloor('ground', 5)).toBe('');
  });

  it('a short reason for every part, without a rule id', () => {
    expect(shortReason('permit', 'steel')).toBe(`kommunens frist for rammetillatelse, ${PERMIT_LAW}`);
    expect(shortReason('frame', 'clt')).toBe('1,0 uker per etasje, anslag');
    expect(shortReason('ground', 'cast')).toBe('25 % av 52 uker, anslag fra Elvebredden');
    for (const part of PARTS) expect(shortReason(part, 'precast')).not.toMatch(/\b(R|S)\d/);
  });

  it('compares with listed projects only, saying whether a time is actual or planned', () => {
    expect(projectLine('statens-hus-nordfjordeid')).toBe(
      `Statens hus Nordfjordeid: ${formatInt(1_880)} m², 3 etasjer i stål, bygget på 11 måneder`,
    );
    expect(projectLine('youngs-gate-2-4')).toBe(
      `Youngs gate 2–4, Oslo: ${formatInt(2_700)} m², planlagt til 21 måneder`,
    );
    expect(() => projectLine('not-listed')).toThrow();
    for (const r of references) expect(projectLine(r.id).startsWith(r.name)).toBe(true);
  });

  it('months of construction, rounded', () => {
    expect(monthsOf(46)).toBe(11);
    expect(monthsOf(52)).toBe(12);
  });
});

describe('B1 the R9 warning names its source', () => {
  it('in short, for the InfoBar and the debrief: project and publisher with year, or the law', () => {
    expect(scheduleSourceShort('elvebredden')).toBe('Elvebredden, Byggeindustrien 2025');
    expect(scheduleSourceShort('valle-wood')).toBe('Valle Wood, TU 2018');
    expect(scheduleSourceShort('tu-2015')).toBe('TU 2015');
    expect(scheduleSourceShort('pbl-21-7')).toBe(PERMIT_LAW);
  });

  it('in full, the frame figure stands beside the student floor size, which follows the floors', () => {
    expect(scheduleSourceText('elvebredden', 'frame', { floors: 4, system: 'steel' })).toMatch(
      /\(rapportert, Byggeindustrien 2025\); dine etasjer er på 575 m²\.$/,
    );
    expect(scheduleSourceText('valle-wood', 'frame', { floors: 7, system: 'clt' })).toMatch(
      /^Referansen er 7 etasjer × 1,0 uker, et anslag\. Til sammenligning planla Valle Wood i Oslo, massivtre, om lag 2,5 uker per etasje på om lag 960 m² og brukte lenger tid \(planlagt, TU 2018\)/,
    );
  });

  it('every part and system has a sentence without a rule id or an exclamation mark', () => {
    for (const system of SYSTEMS)
      for (const part of PARTS) {
        const text = scheduleSourceText(scheduleSource(part, system), part, { floors: 7, system });
        expect(text, `${system} ${part}`).toMatch(/^[A-ZÆØÅ].*\.$/);
        expect(text).not.toMatch(/\b(R|S)\d|!/);
      }
  });
});
