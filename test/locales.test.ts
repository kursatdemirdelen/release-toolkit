import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILT_IN_LOCALES, fill, LOCALE_KEYS, loadLocale } from '../src/pdf/locales.mjs';

describe('built-in locales', () => {
  it.each(BUILT_IN_LOCALES)('%s defines every key and no empty values', (code: string) => {
    const locale = loadLocale(code);
    for (const key of LOCALE_KEYS) expect(locale[key], `${code}.${key}`).toBeTruthy();
    expect(Object.keys(locale).sort()).toEqual([...LOCALE_KEYS].sort());
  });

  it('keeps the same placeholders in every locale', () => {
    const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join();
    const en = loadLocale('en');
    for (const code of BUILT_IN_LOCALES) {
      const locale = loadLocale(code);
      for (const key of LOCALE_KEYS) expect(placeholders(locale[key]), `${code}.${key}`).toBe(placeholders(en[key]));
    }
  });
});

describe('loadLocale', () => {
  it('loads a custom file and falls back to English for missing keys', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rt-locale-'));
    try {
      writeFileSync(join(dir, 'de.json'), JSON.stringify({ htmlLang: 'de', fixes: 'Korrekturen' }));
      const locale = loadLocale('de.json', { cwd: dir });
      expect(locale.fixes).toBe('Korrekturen');
      expect(locale.improvements).toBe('Improvements');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('rejects unknown keys and unknown locales', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rt-locale-'));
    try {
      writeFileSync(join(dir, 'x.json'), JSON.stringify({ typo: 'x' }));
      expect(() => loadLocale('x.json', { cwd: dir })).toThrow(/Unknown locale keys: typo/);
      expect(() => loadLocale('zz', { cwd: dir })).toThrow(/Unknown locale "zz"/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('fill', () => {
  it('replaces known placeholders and keeps unknown ones', () => {
    expect(fill('{a} and {b}', { a: '1' })).toBe('1 and {b}');
  });
});
