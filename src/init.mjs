// `release-toolkit init`: copies the Claude Code skills into a project and writes a starter config.
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CONFIG_FILE, DEFAULT_CONFIG } from './pdf/config.mjs';

export const SKILL_LANGS = ['en', 'tr'];

/** Whether a .gitignore body already lists `entry` on its own line. */
export const hasEntry = (body, entry) => body.split(/\r?\n/).some((line) => line.trim() === entry);

/** Text to append so `entry` ends up on its own line. */
export const withEntry = (body, entry) => `${body === '' || body.endsWith('\n') ? '' : '\n'}${entry}\n`;
const skillsRoot = new URL('../skills/', import.meta.url);

/**
 * @param {{ cwd?: string, lang?: string, skillsDir?: string, force?: boolean }} [options]
 * @returns {{ written: string[], skipped: string[] }}
 */
export const initProject = ({ cwd = process.cwd(), lang = 'en', skillsDir = '.claude/skills', force = false } = {}) => {
  if (!SKILL_LANGS.includes(lang)) throw new Error(`Unknown skill language "${lang}" (use ${SKILL_LANGS.join(' or ')})`);
  const written = [];
  const skipped = [];

  const place = (from, to) => {
    if (existsSync(to) && !force) {
      skipped.push(to);
      return;
    }
    mkdirSync(join(to, '..'), { recursive: true });
    copyFileSync(from, to);
    written.push(to);
  };

  const langDir = new URL(`${lang}/`, skillsRoot);
  for (const entry of readdirSync(langDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    place(new URL(`${entry.name}/SKILL.md`, langDir), resolve(cwd, skillsDir, entry.name, 'SKILL.md'));
  }

  const configPath = resolve(cwd, CONFIG_FILE);
  if (!existsSync(configPath) || force) {
    writeFileSync(configPath, `${JSON.stringify({ ...DEFAULT_CONFIG, locale: lang }, null, 2)}\n`);
    written.push(configPath);
  } else {
    skipped.push(configPath);
  }

  // The PDF/screenshot output folder must not show up in `git status`, or the skills' clean-tree check fails.
  const gitignorePath = resolve(cwd, '.gitignore');
  const entry = `${DEFAULT_CONFIG.releases.outDir}/`;
  const current = existsSync(gitignorePath) ? readFileSync(gitignorePath, 'utf8') : '';
  if (!hasEntry(current, entry)) {
    appendFileSync(gitignorePath, withEntry(current, entry));
    written.push(gitignorePath);
  }
  return { written, skipped };
};
