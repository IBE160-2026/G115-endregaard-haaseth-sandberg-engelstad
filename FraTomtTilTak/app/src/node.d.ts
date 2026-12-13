// Minimal types for the few Node APIs the repo-scan tests (lint, styles, conflict markers) use, so the app needs no @types/node.
declare module 'node:child_process' {
  export function spawnSync(
    command: string,
    args: string[],
    options: { cwd: string; encoding: 'utf8'; timeout: number },
  ): { status: number | null; stdout: string; stderr: string; error?: Error };
}

declare module 'node:fs' {
  export function mkdtempSync(prefix: string): string;
  export function mkdirSync(path: string, options: { recursive: true }): void;
  export function readFileSync(path: string, encoding: 'utf8'): string;
  export function writeFileSync(path: string, data: string): void;
  export function rmSync(path: string, options: { recursive: true; force: true }): void;
  // src/conflictMarkers.test.ts walks the app's folders.
  export function existsSync(path: string): boolean;
  export function readdirSync(
    path: string,
    options: { withFileTypes: true },
  ): { name: string; isDirectory(): boolean }[];
}

declare module 'node:os' {
  export function tmpdir(): string;
}

declare module 'node:url' {
  export function fileURLToPath(url: URL): string;
}

declare const process: { execPath: string; env: Record<string, string | undefined> };
