import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { initProject } from '../src/init.mjs';
import { loadConfig } from '../src/pdf/config.mjs';
import { readReleaseContent } from '../src/pdf/render.mjs';

let dir = '';
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'rt-sample-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const sample = () => join(dir, 'docs/releases/1.0.0.json');

describe('init sample release', () => {
  it.each(['en', 'tr'])('creates a valid %s 1.0.0 release file', (lang: string) => {
    const result = initProject({ cwd: dir, lang });
    expect(result.sample).toBe(sample());
    expect(result.written).toContain(sample());
    const { data } = readReleaseContent('1.0.0', { config: loadConfig({ cwd: dir }), cwd: dir });
    expect(data.version).toBe('1.0.0');
    expect(readFileSync(sample(), 'utf8')).not.toMatch(/1\.[23]/);
  });

  it('writes the sample into the configured releases folder', () => {
    writeFileSync(join(dir, 'release-toolkit.config.json'), JSON.stringify({ releases: { dir: 'notes' } }));
    expect(initProject({ cwd: dir }).sample).toBe(join(dir, 'notes/1.0.0.json'));
  });

  it('adds nothing when the project already has release files, even with force', () => {
    mkdirSync(join(dir, 'docs/releases'), { recursive: true });
    writeFileSync(join(dir, 'docs/releases/2.0.0.json'), '{}');
    expect(initProject({ cwd: dir, force: true }).sample).toBeNull();
    expect(existsSync(sample())).toBe(false);
  });

  it('never replaces an edited 1.0.0 file', () => {
    initProject({ cwd: dir });
    writeFileSync(sample(), 'mine');
    initProject({ cwd: dir, force: true });
    expect(readFileSync(sample(), 'utf8')).toBe('mine');
  });
});

describe('init sample release wording', () => {
  it('uses the right Turkish suffix for the next version', () => {
    initProject({ cwd: dir, lang: 'tr' });
    expect(JSON.parse(readFileSync(sample(), 'utf8')).next.label).toBe("1.1'de geliyor");
  });
});
