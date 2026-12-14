import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { initProject } from '../src/init.mjs';
import { DEFAULT_CONFIG, mergeConfig, validateConfig } from '../src/pdf/config.mjs';
import { loadLocale } from '../src/pdf/locales.mjs';
import { buildReleasePdf, readLogo, readReleaseContent } from '../src/pdf/render.mjs';
import { renderReleaseHtml } from '../src/pdf/template.mjs';

let dir = '';
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'rt-logo-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="20"><rect width="80" height="20" fill="#fff"/></svg>';
const withLogo = (logo: unknown) => mergeConfig(DEFAULT_CONFIG, { brand: { logo } });

describe('readLogo', () => {
  it('returns nothing when no logo is configured', () => {
    expect(readLogo('', dir)).toBe('');
  });

  it.each([
    ['logo.svg', 'image/svg+xml'],
    ['logo.PNG', 'image/png'],
  ])('reads %s from the project folder as a data URI', (name: string, type: string) => {
    writeFileSync(join(dir, name), svg);
    expect(readLogo(name, dir)).toBe(`data:${type};base64,${Buffer.from(svg).toString('base64')}`);
  });

  it('explains a missing file', () => {
    expect(() => readLogo('nope.svg', dir)).toThrow(/Logo file not found.*brand\.logo/);
  });

  it('rejects other file types', () => {
    writeFileSync(join(dir, 'logo.gif'), 'x');
    expect(() => readLogo('logo.gif', dir)).toThrow(/must be a \.png or \.svg/);
  });
});

describe('logo on the cover', () => {
  const render = (logo?: string) => {
    mkdirSync(join(dir, 'docs'), { recursive: true });
    initProject({ cwd: dir });
    const { data } = readReleaseContent('1.0.0', { config: DEFAULT_CONFIG, cwd: dir });
    return renderReleaseHtml(data, { config: DEFAULT_CONFIG, locale: loadLocale('en'), logo });
  };

  it('is shown with the brand name as alt text', () => {
    expect(render('data:image/png;base64,AAAA')).toContain('<img class="logo" src="data:image/png;base64,AAAA" alt="Your Product">');
  });

  it('is left out without a logo', () => {
    expect(render()).not.toContain('<img');
  });

  it('must be a string in the config', () => {
    expect(validateConfig(withLogo(5))).toContain('brand.logo must be a file path');
    expect(validateConfig(withLogo('logo.svg'))).toEqual([]);
  });

  it('stops the PDF build when the file is missing', async () => {
    initProject({ cwd: dir });
    writeFileSync(join(dir, 'release-toolkit.config.json'), JSON.stringify({ brand: { logo: 'nope.png' } }));
    await expect(buildReleasePdf('1.0.0', { cwd: dir })).rejects.toThrow(/Logo file not found/);
  });
});
