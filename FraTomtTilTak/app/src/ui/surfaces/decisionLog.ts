// The decision-log dialog (story 5.7, FR-29, UX-DR18): every log entry read-only, or the empty state, with
// "Last ned" in stage 3. Shares the approval dialog's layer, scrim and key handling (ui/app.ts).

import { LOG_TEXT, type LogRow } from '../../content/decisionLog';

export const LOG_IDS = { title: 'log-dialog-title' } as const;

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The table of rows, or the empty state. */
function logTableHtml(rows: readonly LogRow[]): string {
  if (!rows.length) return `<p class="log-empty">${LOG_TEXT.empty}</p>`;
  const head = LOG_TEXT.columns.map(c => `<th class="log-th" scope="col">${c}</th>`).join('');
  const body = rows.map(row => `<tr>${row.map(cell => `<td class="log-td">${esc(cell)}</td>`).join('')}</tr>`).join('');
  return `<div class="log-scroll" tabindex="0" role="region" aria-labelledby="${LOG_IDS.title}"><table class="log-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

/** The dialog's HTML; `canDownload` adds "Last ned" (stage 3). */
export function logDialogHtml(rows: readonly LogRow[], canDownload: boolean): string {
  const download = canDownload
    ? `<button type="button" class="button button-primary" data-action="downloadLog">${LOG_TEXT.download}</button>`
    : '';
  return `
<div class="scrim"></div>
<div class="dialog dialog-log" role="dialog" aria-modal="true" aria-labelledby="${LOG_IDS.title}">
  <h2 class="dialog-title" id="${LOG_IDS.title}">${LOG_TEXT.title}</h2>
  ${logTableHtml(rows)}
  <div class="action-row">${download}
    <button type="button" class="button button-secondary" data-action="closeLog">${LOG_TEXT.close}</button>
  </div>
</div>`;
}
