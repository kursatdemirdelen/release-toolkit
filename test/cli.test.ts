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
