// Config loading and validation for release-toolkit.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const CONFIG_FILE = 'release-toolkit.config.json';

/**
 * @typedef {object} ToolkitConfig
 * @property {{ name: string, primaryColor: string, darkColor: string, accentColor: string, fontFamily: string, fontCssFile: string, logo: string }} brand
 * @property {string} locale  Built-in code ("en", "tr") or path to a locale JSON file
 * @property {{ dir: string, outDir: string, fileName: string }} releases
 * @property {{ devBranch: string, mainBranch: string, tagFormat: string, mergeStrategy: string, commitRules: string[] }} git
 * @property {{ enabled: boolean, repo: string, doc: string }} compat
 * @property {string[]} verify
 * @property {{ baseUrl: string, outDir: string }} shot
 */

/** @type {ToolkitConfig} */
export const DEFAULT_CONFIG = {
  brand: {
    name: 'Your Product',
    primaryColor: '#1f6bff',
    darkColor: '#0b1530',
    accentColor: '#10a37f',
    fontFamily: '"Segoe UI", "Inter", Arial, sans-serif',
    fontCssFile: '',
    logo: '',
  },
  locale: 'en',
  releases: {
    dir: 'docs/releases',
    outDir: '.release-toolkit',
    fileName: '{brand}-Release-{version}.pdf',
  },
  git: {
    devBranch: 'dev',
    mainBranch: 'main',
    tagFormat: 'v{version}',
    mergeStrategy: 'merge-commit',
    commitRules: [],
  },
  compat: { enabled: false, repo: '', doc: 'docs/versions.md' },
  verify: ['npm run type-check', 'npm run lint', 'npm test', 'npm run build'],
  shot: { baseUrl: 'http://localhost:3000', outDir: '.release-toolkit/shots' },
};

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/** Deep merge; arrays and scalars from `override` replace the base. */
export const mergeConfig = (base, override) => {
  const out = { ...base };
  for (const [key, value] of Object.entries(override ?? {})) {
    out[key] = isPlainObject(value) && isPlainObject(base[key]) ? mergeConfig(base[key], value) : value;
  }
  return out;
};

/** Keys in `user` that the defaults do not have; a misspelled key would otherwise be ignored silently. */
const unknownKeys = (user, base, prefix = '') =>
  Object.entries(user ?? {}).flatMap(([key, value]) => {
    if (!Object.hasOwn(base, key)) return [`Unknown config key "${prefix}${key}"`];
    return isPlainObject(value) && isPlainObject(base[key]) ? unknownKeys(value, base[key], `${prefix}${key}.`) : [];
  });

const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
// Anything that could break out of a CSS declaration is rejected.
const UNSAFE_CSS = /[;{}<>\\]/;

/** Returns a list of problems; an empty list means the config is usable. */
export const validateConfig = (config) => {
  const errors = [];
  for (const key of ['primaryColor', 'darkColor', 'accentColor']) {
    if (!HEX_COLOR.test(config.brand?.[key] ?? '')) errors.push(`brand.${key} must be a hex color like #1f6bff`);
  }
  const font = config.brand?.fontFamily;
  if (typeof font !== 'string' || font.trim() === '' || UNSAFE_CSS.test(font)) {
    errors.push('brand.fontFamily must be a plain CSS font stack (no ; { } < > \\)');
  }
  if (typeof config.brand?.name !== 'string' || config.brand.name.trim() === '') {
    errors.push('brand.name must not be empty');
  }
  if (typeof config.brand?.logo !== 'string') errors.push('brand.logo must be a file path');
  if (!config.releases?.fileName?.includes('{version}')) errors.push('releases.fileName must contain {version}');
  if (!config.git?.tagFormat?.includes('{version}')) errors.push('git.tagFormat must contain {version}');
  if (config.compat?.enabled && !config.compat.repo) errors.push('compat.repo is required when compat.enabled is true');
  return errors;
};

/**
 * Loads `release-toolkit.config.json` (or an explicit path) from `cwd` and merges it over the defaults.
 * A missing default file is fine; a missing explicit file is an error.
 * @param {{ cwd?: string, path?: string }} [options]
 * @returns {ToolkitConfig}
 */
export const loadConfig = ({ cwd = process.cwd(), path } = {}) => {
  const file = resolve(cwd, path ?? CONFIG_FILE);
  let user = {};
  if (existsSync(file)) {
    try {
      user = JSON.parse(readFileSync(file, 'utf8'));
    } catch (error) {
      throw new Error(`Cannot read ${file}: ${error.message}`);
    }
  } else if (path) {
    throw new Error(`Config file not found: ${file}`);
  }
  const settings = Object.fromEntries(Object.entries(user ?? {}).filter(([key]) => key !== '$schema'));
  const config = mergeConfig(DEFAULT_CONFIG, settings);
  const errors = [...unknownKeys(settings, DEFAULT_CONFIG), ...validateConfig(config)];
  if (errors.length) throw new Error(`Invalid config:\n- ${errors.join('\n- ')}`);
  return config;
};

/** Fills `{brand}` and `{version}` placeholders; brand is made filename-safe. */
export const formatFileName = (pattern, { brand, version }) =>
  pattern
    .replaceAll('{brand}', brand.trim().replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'Release')
    .replaceAll('{version}', version);
