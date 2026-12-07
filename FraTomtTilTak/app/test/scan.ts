// Helpers for the source scans in src/engine/purity.test.ts (AD-1) and src/architecture.test.ts
// (spine arrows). One copy, so the two scans read imports and code the same way. Outside src/,
// so it is not app code and no scan applies to it.

/**
 * The code of a file in one pass: comments removed, string and template text replaced by "",
 * and the code inside `${…}` kept. One pass, so `'a//b'` or `'a/*b'` in a string cannot hide the
 * code after it. (Regex literals are not special-cased; engine code has none that hold quotes.)
 */
export function codeOnly(text: string): string {
  let out = '';
  let i = 0;
  let depth = 0;
  const reopen: number[] = []; // brace depth at which each open `${` closes
  const skipTemplateText = () => {
    i++; // past ` or the } that closes ${
    while (i < text.length) {
      if (text[i] === '\\') i += 2;
      else if (text[i] === '`') {
        i++;
        out += '""';
        return;
      } else if (text[i] === '$' && text[i + 1] === '{') {
        i += 2;
        out += '""+(';
        reopen.push(depth++);
        return;
      } else i++;
    }
  };
  while (i < text.length) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i++;
    } else if (c === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      i = end < 0 ? text.length : end + 2;
    } else if (c === "'" || c === '"') {
      i++;
      while (i < text.length && text[i] !== c && text[i] !== '\n') i += text[i] === '\\' ? 2 : 1;
      i++;
      out += '""';
    } else if (c === '`') skipTemplateText();
    else if (c === '}' && reopen.length > 0 && reopen[reopen.length - 1] === depth - 1) {
      depth--;
      reopen.pop();
      out += ')';
      skipTemplateText();
    } else {
      if (c === '{') depth++;
      if (c === '}') depth--;
      out += c;
      i++;
    }
  }
  return out;
}

/** Every module specifier a file imports or re-exports, including dynamic imports, without `?query`. */
export function specifiers(text: string): string[] {
  const pattern =
    /\b(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|\bimport\s*\(\s*['"`]([^'"`$]+)['"`]|\bimport\s+['"]([^'"]+)['"]/g;
  return [...text.matchAll(pattern)].map(m => (m[1] ?? m[2] ?? m[3]).split('?')[0]);
}

/** True when a dynamic import's path is computed, e.g. import(`../ui/${x}`), so no scan can check it. */
export const computedImport = (text: string) => /\bimport\s*\(\s*[^'"\s)]/.test(codeOnly(text).replace(/""\+\(/g, '('));

/** `spec` resolved against the folder of `file` (app-relative with `/`); `<outside>/…` if it climbs above the app. */
export function resolve(file: string, spec: string): string {
  const parts = file.split('/').slice(0, -1);
  let outside = false;
  for (const seg of spec.split('/')) {
    if (seg === '..') {
      if (parts.length === 0) outside = true;
      else parts.pop();
    } else if (seg !== '.') parts.push(seg);
  }
  return outside ? `<outside>/${parts.join('/')}` : parts.join('/');
}
