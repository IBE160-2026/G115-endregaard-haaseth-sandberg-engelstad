// Minimal types for the few Node APIs src/lint.test.ts and src/styles.test.ts use, so the app needs no @types/node.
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
}

declare module 'node:os' {
  export function tmpdir(): string;
}

declare module 'node:url' {
  export function fileURLToPath(url: URL): string;
}

declare const process: { execPath: string; env: Record<string, string | undefined> };
