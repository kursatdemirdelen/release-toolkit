import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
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
    for (const command of ['pdf', 'notes', 'validate', 'init', 'shot']) expect(HELP).toContain(`release-toolkit ${command}`);
  });

  it('requires a path and a label for shot', async () => {
    await expect(main(['shot', '/only-path'])).rejects.toThrow(/Usage: release-toolkit shot/);
  });

  it('prints init next steps after the generated file list', async () => {
    const cwd = process.cwd();
    const dir = mkdtempSync(join(tmpdir(), 'release-toolkit-init-'));
    const originalLog = console.log;
    const lines: string[] = [];
    try {
      process.chdir(dir);
      console.log = (...args) => lines.push(args.join(' '));
      await main(['init']);
    } finally {
      console.log = originalLog;
      process.chdir(cwd);
      rmSync(dir, { recursive: true, force: true });
    }

    const output = lines.join('\n');
    expect(output.indexOf('Next steps:')).toBeGreaterThan(output.lastIndexOf('wrote   '));
    expect(output).toContain('npx playwright install chromium');
    expect(output).toContain('docs/releases/1.0.0.json');
    expect(output).toContain('npx @kursatdemirdelen/release-toolkit validate 1.0.0');
    expect(output).toContain('npx @kursatdemirdelen/release-toolkit pdf 1.0.0');
  });
});
