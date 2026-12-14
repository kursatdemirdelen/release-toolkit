import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { initProject } from '../src/init.mjs';
import { DEFAULT_CONFIG } from '../src/pdf/config.mjs';
import { buildReleasePdf, readReleaseContent, VERSION_PATTERN } from '../src/pdf/render.mjs';

let dir = '';
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'rt-project-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('initProject', () => {
  it.each(['en', 'tr'])('copies the %s skills and writes a config', (lang: string) => {
    const { written, skipped } = initProject({ cwd: dir, lang });
    expect(skipped).toEqual([]);
    expect(written).toHaveLength(6);
    for (const skill of ['release', 'sync-branches', 'ship-dev']) {
      const text = readFileSync(join(dir, '.claude/skills', skill, 'SKILL.md'), 'utf8');
      expect(text).toMatch(new RegExp(`^---\\nname: ${skill}\\n`));
    }
    expect(JSON.parse(readFileSync(join(dir, 'release-toolkit.config.json'), 'utf8')).locale).toBe(lang);
  });

  it('does not overwrite existing files without force', () => {
    initProject({ cwd: dir });
    const file = join(dir, '.claude/skills/release/SKILL.md');
    writeFileSync(file, 'mine');
    expect(initProject({ cwd: dir }).skipped).toHaveLength(4);
    expect(readFileSync(file, 'utf8')).toBe('mine');
    initProject({ cwd: dir, force: true });
    expect(readFileSync(file, 'utf8')).not.toBe('mine');
  });

  it('rejects unknown languages', () => {
    expect(() => initProject({ cwd: dir, lang: 'xx' })).toThrow(/Unknown skill language/);
  });
});

describe('skills carry no project-specific leftovers', () => {
  it.each(['en', 'tr'])('%s skills mention the config and no fixed branch commands', (lang: string) => {
    initProject({ cwd: dir, lang });
    for (const skill of ['release', 'sync-branches', 'ship-dev']) {
      const text = readFileSync(join(dir, '.claude/skills', skill, 'SKILL.md'), 'utf8');
      expect(text).toContain('release-toolkit.config.json');
      expect(text).not.toMatch(/origin\/(dev|main)\b/);
    }
  });
});

describe('readReleaseContent', () => {
  const config = DEFAULT_CONFIG;

  it('rejects malformed versions before touching the disk', () => {
    expect(VERSION_PATTERN.test('1.2.0')).toBe(true);
    expect(VERSION_PATTERN.test('1.2')).toBe(false);
    expect(() => readReleaseContent('../x', { config, cwd: dir })).toThrow(/Invalid version/);
    expect(() => readReleaseContent(undefined as unknown as string, { config, cwd: dir })).toThrow(/Invalid version/);
  });

  it('reports a missing content file', () => {
    expect(() => readReleaseContent('1.0.0', { config, cwd: dir })).toThrow(/Content file not found/);
  });

  it('reports a version that does not match the file name', () => {
    mkdirSync(join(dir, 'docs/releases'), { recursive: true });
    const example = JSON.parse(readFileSync(new URL('../examples/en/releases/1.2.0.json', import.meta.url), 'utf8'));
    writeFileSync(join(dir, 'docs/releases/1.0.0.json'), JSON.stringify(example));
    expect(() => readReleaseContent('1.0.0', { config, cwd: dir })).toThrow(/does not match the file name/);
  });
});

describe('buildReleasePdf (real Chromium)', () => {
  it('renders the English example into a two-page PDF', async () => {
    const out = join(dir, 'out', 'notes.pdf');
    const file = await buildReleasePdf('1.2.0', {
      cwd: fileURLToPath(new URL("..", import.meta.url)),
      configPath: 'examples/en/release-toolkit.config.json',
      outFile: out,
    });
    expect(file).toBe(out);
    expect(existsSync(out)).toBe(true);
    const text = readFileSync(out).toString('latin1');
    expect(text.startsWith('%PDF-')).toBe(true);
    expect(text.match(/\/Type\s*\/Page\b/g)?.length).toBe(2);
  }, 60_000);
});
