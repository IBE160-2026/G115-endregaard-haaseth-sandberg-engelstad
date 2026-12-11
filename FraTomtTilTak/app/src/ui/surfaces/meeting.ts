// The site-office meeting in the Oppdrag step (story 2.3): the client gives the order one line at a
// time. The surface is mounted once per opening; after that only the lines region and the primary
// button's text change, so the button keeps focus. The four learning goals show under the buttons from
// line 1 (R1 follow-up F11). Pure HTML; text from content.
import { MEETING } from '../../content/meeting';
import { meetingGoalsHtml } from './goals';

/** One line of the meeting. */
export const meetingLineHtml = (line: string) => `<p class="meeting-line">${line}</p>`;

/** The lines shown so far: line 0 up to and including `upTo`. */
export function meetingLinesHtml(lines: readonly string[], upTo: number): string {
  return lines
    .slice(0, upTo + 1)
    .map(meetingLineHtml)
    .join('');
}

/** The primary button's label on line `line` of `count`. */
export const meetingNextLabel = (line: number, count: number) => (line >= count - 1 ? MEETING.end : MEETING.next);

export function meetingHtml(lines: readonly string[], line: number): string {
  return `
<div class="meeting">
  <h2 class="meeting-heading" tabindex="-1">${MEETING.heading}</h2>
  <p class="meeting-speaker">${MEETING.speaker}</p>
  <div class="meeting-lines" data-region="meeting-lines" aria-live="polite">${meetingLinesHtml(lines, line)}</div>
  <div class="action-row">
    <button type="button" class="button button-primary" data-action="meetingNext">${meetingNextLabel(line, lines.length)}</button>
    <button type="button" class="button button-secondary" data-action="meetingSkip">${MEETING.skip}</button>
  </div>${meetingGoalsHtml()}
</div>`;
}
