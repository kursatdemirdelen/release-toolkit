import { readFileSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';
import { parseArgs } from './args.mjs';
import { initProject } from './init.mjs';
import { renderReleaseMarkdown } from './markdown.mjs';
import { loadConfig } from './pdf/config.mjs';
import { loadLocale } from './pdf/locales.mjs';
import { buildReleasePdf, readReleaseContent } from './pdf/render.mjs';
import { takeScreenshot } from './shot/ui-shot.mjs';

/** Path relative to the working directory when it lies inside it, otherwise unchanged. */
export const displayPath = (file, cwd = process.cwd()) => {
  const rel = relative(cwd, file);
  return rel === '' || rel.startsWith('..') || /^[A-Za-z]:/.test(rel) ? file : rel.split(/[\\/]/).join('/');
};

export const HELP = `release-toolkit

Usage:
  release-toolkit --version, -v
      Print the installed version.
  release-toolkit pdf <version> [--locale en|tr|de|file] [--config file] [--out file]
      (--lang works as another name for --locale)
      Build <releases.dir>/<version>.json into an A4 PDF.
  release-toolkit notes <version> [--locale en|tr|de|file] [--config file] [--out file]
      Print the release notes as Markdown (for a GitHub Release or a changelog), or write them to a file.
  release-toolkit validate <version> [--config file]
      Check the content file without rendering.
  release-toolkit init [--lang en|tr] [--skills-dir dir] [--force]
      Copy the Claude Code skills into .claude/skills, write release-toolkit.config.json
      and, when there are no release notes yet, a sample 1.0.0.json.
  release-toolkit shot <path> <label> [--base-url url] [--storage-state file] [--mobile] [--full]
                       [--out-dir dir] [--channel chrome] [--login-path /login]
      Take a before/after screenshot of a running app.
`;

/** @param {string[]} argv */
export const main = async (argv) => {
  const [command, ...rest] = argv;
  switch (command) {
    case '--version':
    case '-v':
      console.log(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version);
      return;
    case 'pdf': {
      const { positionals, flags } = parseArgs(rest, { values: ['locale', 'lang', 'config', 'out'] });
      if (!positionals[0]) throw new Error('Usage: release-toolkit pdf <version> [--locale en|tr|de|file] [--config file] [--out file]');
      const file = await buildReleasePdf(positionals[0], {
        configPath: /** @type {string | undefined} */ (flags.config),
        locale: /** @type {string | undefined} */ (flags.locale ?? flags.lang),
        outFile: /** @type {string | undefined} */ (flags.out),
      });
      console.log(`PDF ready: ${displayPath(file)}`);
      return;
    }
    case 'notes': {
      const { positionals, flags } = parseArgs(rest, { values: ['locale', 'lang', 'config', 'out'] });
      if (!positionals[0]) throw new Error('Usage: release-toolkit notes <version> [--locale en|tr|de|file] [--config file] [--out file]');
      const config = loadConfig({ path: /** @type {string | undefined} */ (flags.config) });
      const { data } = readReleaseContent(positionals[0], { config, cwd: process.cwd() });
      const locale = loadLocale(/** @type {string | undefined} */ (flags.locale ?? flags.lang) ?? config.locale);
      const markdown = renderReleaseMarkdown(data, { locale });
      if (flags.out) {
        writeFileSync(/** @type {string} */ (flags.out), markdown);
        console.log(`Notes ready: ${displayPath(/** @type {string} */ (flags.out))}`);
      } else {
        process.stdout.write(markdown);
      }
      return;
    }
    case 'validate': {
      const { positionals, flags } = parseArgs(rest, { values: ['config'] });
      if (!positionals[0]) throw new Error('Usage: release-toolkit validate <version> [--config file]');
      const config = loadConfig({ path: /** @type {string | undefined} */ (flags.config) });
      const { source } = readReleaseContent(positionals[0], { config, cwd: process.cwd() });
      console.log(`OK: ${displayPath(source)}`);
      return;
    }
    case 'init': {
      const { flags } = parseArgs(rest, { booleans: ['force'], values: ['lang', 'skills-dir'] });
      const { written, skipped, sample } = initProject({
        lang: /** @type {string | undefined} */ (flags.lang),
        skillsDir: /** @type {string | undefined} */ (flags['skills-dir']),
        force: Boolean(flags.force),
      });
      written.forEach((file) => console.log(`wrote   ${displayPath(file)}`));
      skipped.forEach((file) => console.log(`exists  ${displayPath(file)} (use --force to overwrite)`));
      console.log('\nNext steps:');
      console.log('  1. Install Chromium: npx playwright install chromium');
      console.log(sample ? `  2. Edit the sample release notes in ${displayPath(sample)}` : '  2. Write your release notes as <version>.json in your releases folder');
      console.log('  3. Validate: npx @kursatdemirdelen/release-toolkit validate 1.0.0');
      console.log('  4. Build the PDF: npx @kursatdemirdelen/release-toolkit pdf 1.0.0');
      return;
    }
    case 'shot': {
      const { positionals, flags } = parseArgs(rest, {
        booleans: ['mobile', 'full'],
        values: ['base-url', 'storage-state', 'out-dir', 'channel', 'login-path'],
      });
      const [path, label] = positionals;
      if (!path || !label) throw new Error('Usage: release-toolkit shot <path> <label> [options]');
      const file = await takeScreenshot({
        path,
        label,
        baseUrl: /** @type {string | undefined} */ (flags['base-url']),
        storageState: /** @type {string | undefined} */ (flags['storage-state']),
        outDir: /** @type {string | undefined} */ (flags['out-dir']),
        channel: /** @type {string | undefined} */ (flags.channel),
        loginPath: /** @type {string | undefined} */ (flags['login-path']),
        mobile: Boolean(flags.mobile),
        full: Boolean(flags.full),
      });
      console.log(displayPath(file));
      return;
    }
    case undefined:
    case '--help':
    case '-h':
    case 'help':
      console.log(HELP);
      return;
    default:
      throw new Error(`Unknown command "${command}"\n\n${HELP}`);
  }
};
