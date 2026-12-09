// The 3D card's quality steps (story 2.12; story 2.4 had two). Plain data, so a test can check them
// without three.js. view3d.ts starts at the step the URL asks for and steps down when the frame rate is low.

/** The quality steps, best first. */
export const STEPS = ['high', 'medium', 'low'] as const;
export type Step = (typeof STEPS)[number];

export interface StepSettings {
  /** The highest device pixel ratio to render at. */
  readonly pixelRatio: number;
  /** Ambient occlusion (GTAO). */
  readonly ao: boolean;
  /** Shadow map size, pixels. */
  readonly shadow: number;
  /** People and cars in the street. */
  readonly traffic: boolean;
  /** 2K facade maps instead of 1K. */
  readonly hiRes: boolean;
  /** Story 4.11: workers per figure on the site (the text count stays exact). */
  readonly siteFigures: number;
  /** Story 4.11: the crane, the excavator and the workers move. */
  readonly siteMotion: boolean;
}

/**
 * High: 2K facades, people and cars, ambient occlusion, sharp shadows. Medium: 1K facades, no people or
 * cars, no ambient occlusion. Low: story 2.4's low step (pixel ratio 1, small shadows). Story 4.11: the site is
 * reduced first, one figure per 4 workers from medium, and nothing moves on low.
 */
export const STEP_SETTINGS: Record<Step, StepSettings> = {
  high: { pixelRatio: 2, ao: true, shadow: 4_096, traffic: true, hiRes: true, siteFigures: 1, siteMotion: true },
  medium: {
    pixelRatio: 1.25,
    ao: false,
    shadow: 2_048,
    traffic: false,
    hiRes: false,
    siteFigures: 4,
    siteMotion: true,
  },
  low: { pixelRatio: 1, ao: false, shadow: 1_024, traffic: false, hiRes: false, siteFigures: 4, siteMotion: false },
};

const NAMES: Record<string, Step> = { hoy: 'high', middels: 'medium', lav: 'low' };

/** The step to start at: `?kvalitet=hoy`, `middels` or `lav`, otherwise high. */
export function startStep(search: string): Step {
  const q = new URLSearchParams(search).get('kvalitet') ?? '';
  return Object.hasOwn(NAMES, q) ? NAMES[q] : 'high';
}

/** True when the URL names a step: then it stays, and the automatic drop is off (testing, screenshots). */
export function fixedStep(search: string): boolean {
  return Object.hasOwn(NAMES, new URLSearchParams(search).get('kvalitet') ?? '');
}

/** The next step down, or the same step when it is already the lowest. */
export function stepDown(step: Step): Step {
  return STEPS[Math.min(STEPS.indexOf(step) + 1, STEPS.length - 1)];
}

/** Story 6.5: the DOM event the 3D card sends about once a second while measuring (`?maaling`). */
export const FPS_EVENT = 'view3d-fps';

/** What an FPS_EVENT carries: frames per second over the last second, and the quality step in use. */
export interface FpsDetail {
  readonly fps: number;
  readonly step: Step;
}

/** True when the URL asks for the measuring panel (`?maaling`, story 6.5). */
export const measuring = (search: string): boolean => new URLSearchParams(search).has('maaling');
