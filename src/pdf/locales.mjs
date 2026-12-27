// Locale loading: built-in codes ("en", "tr", "de") or a path to your own JSON file.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const builtIn = (code) => new URL(`./locales/${code}.json`, import.meta.url);

export const LOCALE_KEYS = Object.keys(JSON.parse(readFileSync(builtIn('en'), 'utf8')));

/** Lists the built-in locale codes. */
export const BUILT_IN_LOCALES = ['en', 'tr', 'de'];

/**
 * Loads a locale. Missing keys fall back to English so a partial custom file still works;
 * unknown keys are rejected to catch typos.
 * @param {string} locale  "en", "tr", "de" or a path to a JSON file
 * @param {{ cwd?: string }} [options]
 * @returns {Record<string, string>}
 */
export const loadLocale = (locale, { cwd = process.cwd() } = {}) => {
  const english = JSON.parse(readFileSync(builtIn('en'), 'utf8'));
  if (locale === 'en') return english;

  let source;
  if (BUILT_IN_LOCALES.includes(locale)) {
    source = builtIn(locale);
  } else {
    const file = resolve(cwd, locale);
    if (!existsSync(file)) {
      throw new Error(`Unknown locale "${locale}": use ${BUILT_IN_LOCALES.join(', ')} or a path to a JSON file`);
    }
    source = file;
  }
  const custom = JSON.parse(readFileSync(source, 'utf8'));
  const unknown = Object.keys(custom).filter((key) => !LOCALE_KEYS.includes(key));
  if (unknown.length) throw new Error(`Unknown locale keys: ${unknown.join(', ')}`);
  return { ...english, ...custom };
};

/** Replaces `{name}` placeholders. */
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);
