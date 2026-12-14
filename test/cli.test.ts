import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { displayPath, HELP, main } from '../src/cli.mjs';

describe('displayPath', () => {
  const cwd = resolve('project');

  it('shows paths inside the working directory as relative, with forward slashes', () => {
    expect(displayPath(join(cwd, '.claude', 'skills', 'release', 'SKILL.md'), cwd)).toBe('.claude/skills/release/SKILL.md');
  });

  it('keeps paths outside the working directory unchanged', () => {
    const outside = resolve('elsewhere', 'file.pdf');
    expect(displayPath(outside, cwd)).toBe(outside);
  });

  it('keeps the directory itself unchanged', () => {
    expect(displayPath(cwd, cwd)).toBe(cwd);
  });
});

describe('main', () => {
  it.each(['--version', '-v'])('prints the package version with %s', (flag) => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    const bin = fileURLToPath(new URL('../bin/release-toolkit.mjs', import.meta.url));
    const stdout = execFileSync(process.execPath, [bin, flag], { cwd: tmpdir(), encoding: 'utf8' });
    expect(stdout.trim()).toBe(pkg.version);
  });

  it('documents both version flags in help', () => {
    expect(HELP).toContain('release-toolkit --version, -v');
  });

  it('rejects unknown commands with the help text', async () => {
    await expect(main(['nope'])).rejects.toThrow(/Unknown command "nope"[\s\S]*Usage:/);
  });

  it('lists every command in the help', () => {
    for (const command of ['pdf', 'validate', 'init', 'shot']) expect(HELP).toContain(`release-toolkit ${command}`);
  });

  it('requires a path and a label for shot', async () => {
    await expect(main(['shot', '/only-path'])).rejects.toThrow(/Usage: release-toolkit shot/);
  });
});
