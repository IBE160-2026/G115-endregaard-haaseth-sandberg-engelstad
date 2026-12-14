import { describe, expect, it } from 'vitest';
import { version } from '../package.json';
import { VERSION } from './version';

describe('VERSION', () => {
  it('is v1.0, from package.json', () => {
    expect(version).toBe('1.0.0');
    expect(VERSION).toBe('v1.0');
  });
});
