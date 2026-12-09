// `release-toolkit init`: copies the Claude Code skills into a project and writes a starter config.
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CONFIG_FILE, DEFAULT_CONFIG } from './pdf/config.mjs';

export const SKILL_LANGS = ['en', 'tr'];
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
  return { written, skipped };
};
