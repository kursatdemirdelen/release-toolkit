// `release-toolkit init`: copies the Claude Code skills into a project and writes a starter config and sample release.
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CONFIG_FILE, DEFAULT_CONFIG, loadConfig } from './pdf/config.mjs';

export const SKILL_LANGS = ['en', 'tr'];

/** Whether a .gitignore body already lists `entry` on its own line. */
export const hasEntry = (body, entry) => body.split(/\r?\n/).some((line) => line.trim() === entry);

/** Text to append so `entry` ends up on its own line. */
export const withEntry = (body, entry) => `${body === '' || body.endsWith('\n') ? '' : '\n'}${entry}\n`;
const skillsRoot = new URL('../skills/', import.meta.url);
const examplesRoot = new URL('../examples/', import.meta.url);

/**
 * Writes a fictional `1.0.0.json` so `validate` and `pdf` work right away.
 * Real release notes are never touched: nothing happens once the folder holds any JSON file.
 * @returns {string | null} path of the written file
 */
const placeSample = (cwd, lang) => {
  const dir = resolve(cwd, loadConfig({ cwd }).releases.dir);
  if (existsSync(dir) && readdirSync(dir).some((name) => name.endsWith('.json'))) return null;
  const example = readFileSync(new URL(`${lang}/releases/1.2.0.json`, examplesRoot), 'utf8');
  const file = join(dir, '1.0.0.json');
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, example.replaceAll('1.2', '1.0').replace("1.3'te", "1.1'de").replaceAll('1.3', '1.1'));
  return file;
};

/**
 * @param {{ cwd?: string, lang?: string, skillsDir?: string, force?: boolean }} [options]
 * @returns {{ written: string[], skipped: string[], sample: string | null }}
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
  const sample = placeSample(cwd, lang);
  if (sample) written.push(sample);
  return { written, skipped, sample };
};
