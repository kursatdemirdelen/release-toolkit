import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, formatFileName, loadConfig, mergeConfig, validateConfig } from '../src/pdf/config.mjs';

let dir = '';
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'rt-config-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('mergeConfig', () => {
  it('merges nested objects and replaces arrays', () => {
    const merged = mergeConfig(DEFAULT_CONFIG, { brand: { name: 'Acme' }, verify: ['npm test'] });
    expect(merged.brand.name).toBe('Acme');
    expect(merged.brand.primaryColor).toBe(DEFAULT_CONFIG.brand.primaryColor);
    expect(merged.verify).toEqual(['npm test']);
  });

  it('does not mutate the defaults', () => {
    mergeConfig(DEFAULT_CONFIG, { brand: { name: 'Acme' } });
    expect(DEFAULT_CONFIG.brand.name).toBe('Your Product');
  });
});

describe('validateConfig', () => {
  it('accepts the defaults', () => {
    expect(validateConfig(DEFAULT_CONFIG)).toEqual([]);
  });

  it('rejects bad colors and CSS-breaking font stacks', () => {
    const config = mergeConfig(DEFAULT_CONFIG, {
      brand: { primaryColor: 'red', fontFamily: 'Arial; } body { display:none' },
    });
    const errors = validateConfig(config);
    expect(errors.some((e: string) => e.startsWith('brand.primaryColor'))).toBe(true);
    expect(errors.some((e: string) => e.startsWith('brand.fontFamily'))).toBe(true);
  });

  it('requires {version} in file name and tag format, and a repo for compat', () => {
    const config = mergeConfig(DEFAULT_CONFIG, {
      releases: { fileName: 'notes.pdf' },
      git: { tagFormat: 'release' },
      compat: { enabled: true },
    });
    expect(validateConfig(config)).toHaveLength(3);
  });
});

describe('loadConfig', () => {
  it('returns defaults when the default file is missing', () => {
    expect(loadConfig({ cwd: dir })).toEqual(DEFAULT_CONFIG);
  });

  it('merges release-toolkit.config.json over the defaults', () => {
    writeFileSync(join(dir, 'release-toolkit.config.json'), JSON.stringify({ brand: { name: 'Acme' }, locale: 'tr' }));
    const config = loadConfig({ cwd: dir });
    expect(config.brand.name).toBe('Acme');
    expect(config.locale).toBe('tr');
    expect(config.git.devBranch).toBe('dev');
  });

  it('fails for a missing explicit file and for broken JSON', () => {
    expect(() => loadConfig({ cwd: dir, path: 'nope.json' })).toThrow(/not found/);
    writeFileSync(join(dir, 'bad.json'), '{ nope');
    expect(() => loadConfig({ cwd: dir, path: 'bad.json' })).toThrow(/Cannot read/);
  });

  it('throws with every problem listed for an invalid config', () => {
    writeFileSync(join(dir, 'release-toolkit.config.json'), JSON.stringify({ brand: { darkColor: 'x' } }));
    expect(() => loadConfig({ cwd: dir })).toThrow(/Invalid config[\s\S]*brand\.darkColor/);
  });
});

describe('formatFileName', () => {
  it('fills the placeholders and makes the brand file-name safe', () => {
    expect(formatFileName('{brand}-Release-{version}.pdf', { brand: 'Acme Tasks!', version: '1.2.0' })).toBe(
      'Acme-Tasks-Release-1.2.0.pdf'
    );
  });

  it('falls back to "Release" for a brand without letters', () => {
    expect(formatFileName('{brand}-{version}.pdf', { brand: '!!!', version: '1.0.0' })).toBe('Release-1.0.0.pdf');
  });
});
