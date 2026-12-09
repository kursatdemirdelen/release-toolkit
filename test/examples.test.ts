import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/pdf/config.mjs';
import { loadLocale } from '../src/pdf/locales.mjs';
import { renderReleaseHtml, validateRelease } from '../src/pdf/template.mjs';

const root = new URL('../', import.meta.url);

describe.each(['en', 'tr'])('examples/%s', (lang: string) => {
  const configPath = new URL(`examples/${lang}/release-toolkit.config.json`, root);
  const content = JSON.parse(readFileSync(new URL(`examples/${lang}/releases/1.2.0.json`, root), 'utf8'));

  it('has valid content', () => {
    expect(validateRelease(content)).toEqual([]);
    expect(content.version).toBe('1.2.0');
  });

  it('has a loadable config that matches its language', () => {
    const config = loadConfig({ cwd: fileURLToPath(root), path: fileURLToPath(configPath) });
    expect(config.locale).toBe(lang);
  });

  it('renders with its locale', () => {
    const html = renderReleaseHtml(content, { locale: loadLocale(lang) });
    expect(html).toContain(`<html lang="${lang}">`);
  });
});

describe('example content is generic', () => {
  it('has no files besides the fictional examples', () => {
    expect(readdirSync(new URL('examples/', root)).sort()).toEqual(['en', 'output', 'tr']);
  });
});
