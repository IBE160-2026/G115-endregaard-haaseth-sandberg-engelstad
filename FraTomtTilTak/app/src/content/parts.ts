// The six main part names, the one place they are written (story 2.6 review). A leaf: it imports the
// Part type only, so the landing page can use it without bundling the engine, and schedule.ts and
// durations.ts both read it without importing each other.

import type { Part } from '../engine/data/params';

/** The six main parts as the student reads them, in R6 order. */
export const PART_NAME: Record<Part, string> = {
  permit: 'Prosjektering og tillatelse',
  ground: 'Grunnarbeid',
  frame: 'Råbygg',
  envelope: 'Tett bygg',
  interior: 'Teknikk og innredning',
  handover: 'Overlevering',
};
