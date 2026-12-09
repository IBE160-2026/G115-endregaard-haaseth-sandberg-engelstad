// Story 6.5: the measuring panel's text (`?maaling`, NFR-3, NFR-4). Shown only to the group's test rounds.

/** The panel, its rows and the line "Kopier" puts on the clipboard for the results sheet. */
export const MEASURE = {
  title: 'Måling',
  stage: { plan: 'Planlegging', run: 'Gjennomføring', debrief: 'Evaluering' },
  total: 'Totalt',
  fps: 'Bilder per sekund',
  /** Before the first sample, or without WebGL (the 3D card shows its drawing). */
  fpsNone: 'ikke målt',
  fpsValue: (now: number, lowest: number) => `${now} (laveste ${lowest})`,
  quality: 'Kvalitet',
  step: { high: 'høy', medium: 'middels', low: 'lav' },
  copy: 'Kopier',
  copied: 'Kopiert',
} as const;
