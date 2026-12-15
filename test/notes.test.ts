import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { main } from '../src/cli.mjs';
import { initProject } from '../src/init.mjs';
import { renderReleaseMarkdown } from '../src/markdown.mjs';
import { loadLocale } from '../src/pdf/locales.mjs';

const example = (lang: string) =>
  JSON.parse(readFileSync(new URL(`../examples/${lang}/releases/1.2.0.json`, import.meta.url), 'utf8'));

describe('renderReleaseMarkdown', () => {
  const md = renderReleaseMarkdown(example('en'), { locale: loadLocale('en') });

  it('starts with the lead and lists features with their tag, description and bullets', () => {
    expect(md.startsWith('Acme Tasks 1.2 adds a weekly planner')).toBe(true);
    expect(md).toContain(
      '### New features\n\n' +
        '- **Weekly planner** `New`: A new board shows the whole week at a glance and lets you move work between days.\n' +
        '  - Drag and drop between days\n',
    );
  });

  it('adds the optional note after an improvement', () => {
    expect(md).toContain('### Improvements\n\n- Search finds tasks by assignee and due date (Use the filter chips under the search box)\n');
  });

  it('lists fixes and what comes next', () => {
    expect(md).toContain('### Fixes\n\n- Tasks no longer appear twice after a slow connection\n');
    expect(md).toContain('### What is next\n\n**Time tracking**: ');
  });

  it('uses the headings of the chosen locale', () => {
    const tr = renderReleaseMarkdown(example('tr'), { locale: loadLocale('tr') });
    expect(tr).toContain('### Yeni özellikler');
    expect(tr).toContain('### Düzeltmeler');
  });

  it('leaves out the next section when the release has none', () => {
    const data = example('en');
    delete data.next;
    expect(renderReleaseMarkdown(data, { locale: loadLocale('en') })).not.toContain('What is next');
  });

  it('ends with exactly one newline', () => {
    expect(md.endsWith('\n') && !md.endsWith('\n\n')).toBe(true);
  });
});

describe('notes command', () => {
  const cwd = process.cwd();
  let dir = '';
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'rt-notes-'));
    initProject({ cwd: dir });
    process.chdir(dir);
  });
  afterEach(() => {
    process.chdir(cwd);
    rmSync(dir, { recursive: true, force: true });
  });

  const capture = async (args: string[]) => {
    const original = console.log;
    const lines: string[] = [];
    const write = process.stdout.write.bind(process.stdout);
    console.log = (...parts) => lines.push(parts.join(' '));
    process.stdout.write = ((chunk: string) => lines.push(chunk)) as unknown as typeof process.stdout.write;
    try {
      await main(args);
    } finally {
      console.log = original;
      process.stdout.write = write;
    }
    return lines.join('\n');
  };

  it('prints the Markdown for a version', async () => {
    expect(await capture(['notes', '1.0.0'])).toContain('### New features');
  });

  it('writes a file with --out', async () => {
    const out = join(dir, 'notes.md');
    await capture(['notes', '1.0.0', '--out', out]);
    expect(readFileSync(out, 'utf8')).toContain('### Fixes');
  });

  it('shows the usage without a version', async () => {
    await expect(main(['notes'])).rejects.toThrow('Usage: release-toolkit notes <version>');
  });
});
