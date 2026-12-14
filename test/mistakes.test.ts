import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { main } from '../src/cli.mjs';
import { initProject } from '../src/init.mjs';
import { CONFIG_FILE, loadConfig } from '../src/pdf/config.mjs';
import { validateRelease } from '../src/pdf/template.mjs';

const example = (lang: string) =>
  JSON.parse(readFileSync(new URL(`../examples/${lang}/releases/1.2.0.json`, import.meta.url), 'utf8'));

const cwd = process.cwd();
let dir = '';
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'rt-mistakes-'));
});
afterEach(() => {
  process.chdir(cwd);
  rmSync(dir, { recursive: true, force: true });
});

const config = (value: object) => {
  writeFileSync(join(dir, CONFIG_FILE), JSON.stringify(value));
  return () => loadConfig({ cwd: dir });
};

describe('unknown config keys', () => {
  it('names every misspelled key with its full path', () => {
    expect(config({ locle: 'tr', brand: { primarycolor: '#000' } })).toThrow(/Unknown config key "locle"[\s\S]*"brand\.primarycolor"/);
  });

  it('allows $schema and the file written by init', () => {
    expect(config({ $schema: './x.json' })).not.toThrow();
    rmSync(join(dir, CONFIG_FILE));
    initProject({ cwd: dir });
    expect(() => loadConfig({ cwd: dir })).not.toThrow();
  });

  it.each(['en', 'tr'])('accepts the %s example config', (lang: string) => {
    const path = new URL(`../examples/${lang}/release-toolkit.config.json`, import.meta.url);
    expect(config(JSON.parse(readFileSync(path, 'utf8')))).not.toThrow();
  });
});

describe('unknown content fields', () => {
  it.each(['en', 'tr'])('accepts the %s example', (lang: string) => {
    expect(validateRelease(example(lang))).toEqual([]);
  });

  it('reports misspelled fields at every level', () => {
    const data = example('en');
    data.rollouts = data.rollout;
    data.features[0].bulets = [];
    data.next.titel = 'x';
    data.labels = { nextTitel: 'x' };
    expect(validateRelease(data)).toEqual([
      'unknown field "rollouts"',
      'unknown field "features[0].bulets"',
      'unknown field "next.titel"',
      'unknown field "labels.nextTitel"',
    ]);
  });
});

describe('command line mistakes', () => {
  it.each(['validate', 'pdf'])('shows the usage when %s has no version', async (command) => {
    await expect(main([command])).rejects.toThrow(`Usage: release-toolkit ${command} <version>`);
  });

  it('accepts --lang as another name for --locale', async () => {
    initProject({ cwd: dir });
    process.chdir(dir);
    await expect(main(['pdf', '1.0.0', '--lang', 'xx'])).rejects.toThrow(/Unknown locale "xx"/);
  });
});
