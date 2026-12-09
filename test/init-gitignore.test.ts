import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { hasEntry, initProject, withEntry } from '../src/init.mjs';

let dir = '';
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'rt-ignore-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const read = () => readFileSync(join(dir, '.gitignore'), 'utf8');

describe('hasEntry / withEntry', () => {
  it('finds an entry on its own line, with LF or CRLF', () => {
    expect(hasEntry('a\n.release-toolkit/\n', '.release-toolkit/')).toBe(true);
    expect(hasEntry('a\r\n.release-toolkit/\r\n', '.release-toolkit/')).toBe(true);
    expect(hasEntry('x.release-toolkit/y\n', '.release-toolkit/')).toBe(false);
  });

  it('adds a separating newline only when needed', () => {
    expect(withEntry('', 'x/')).toBe('x/\n');
    expect(withEntry('a\n', 'x/')).toBe('x/\n');
    expect(withEntry('a', 'x/')).toBe('\nx/\n');
  });
});

describe('initProject .gitignore', () => {
  it('creates it with the output folder', () => {
    initProject({ cwd: dir });
    expect(read()).toBe('.release-toolkit/\n');
  });

  it('appends to an existing file once, even when run twice', () => {
    writeFileSync(join(dir, '.gitignore'), 'node_modules/');
    initProject({ cwd: dir });
    initProject({ cwd: dir, force: true });
    expect(read()).toBe('node_modules/\n.release-toolkit/\n');
  });

  it('leaves the file alone when the entry exists', () => {
    writeFileSync(join(dir, '.gitignore'), '.release-toolkit/\r\n');
    initProject({ cwd: dir });
    expect(read()).toBe('.release-toolkit/\r\n');
  });
});
