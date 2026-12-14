// Turns release content JSON into an A4 PDF with Playwright (Chromium).
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { formatFileName, loadConfig } from './config.mjs';
import { loadLocale } from './locales.mjs';
import { renderFooter, renderReleaseHtml, validateRelease } from './template.mjs';

export const VERSION_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

/**
 * Reads and validates `<releases.dir>/<version>.json`.
 * @returns {{ data: any, source: string }}
 */
export const readReleaseContent = (version, { config, cwd }) => {
  if (!VERSION_PATTERN.test(version ?? '')) throw new Error(`Invalid version "${version}" (expected X.Y.Z)`);
  const source = resolve(cwd, config.releases.dir, `${version}.json`);
  if (!existsSync(source)) throw new Error(`Content file not found: ${source}`);
  let data;
  try {
    data = JSON.parse(readFileSync(source, 'utf8'));
  } catch (error) {
    throw new Error(`Cannot parse ${source}: ${error.message}`);
  }
  const errors = validateRelease(data);
  if (data?.version !== version) errors.push(`"version" (${data?.version}) does not match the file name (${version})`);
  if (errors.length) throw new Error(`${source} is invalid:\n- ${errors.join('\n- ')}`);
  return { data, source };
};

const LOGO_TYPES = { '.png': 'image/png', '.svg': 'image/svg+xml' };

/**
 * Reads `brand.logo` as a data URI, so the page needs no file access.
 * @returns {string} empty when no logo is configured
 */
export const readLogo = (logo, cwd) => {
  if (!logo) return '';
  const file = resolve(cwd, logo);
  const type = LOGO_TYPES[extname(file).toLowerCase()];
  if (!type) throw new Error(`brand.logo must be a .png or .svg file: ${logo}`);
  if (!existsSync(file)) throw new Error(`Logo file not found: ${file} (check brand.logo)`);
  return `data:${type};base64,${readFileSync(file).toString('base64')}`;
};

/**
 * Builds the PDF for one version.
 * @param {string} version
 * @param {{ cwd?: string, configPath?: string, locale?: string, outFile?: string }} [options]
 * @returns {Promise<string>} path of the written PDF
 */
export const buildReleasePdf = async (version, { cwd = process.cwd(), configPath, locale, outFile } = {}) => {
  const config = loadConfig({ cwd, path: configPath });
  const { data } = readReleaseContent(version, { config, cwd });
  const labels = loadLocale(locale ?? config.locale, { cwd });

  const fontCss = config.brand.fontCssFile ? readFileSync(resolve(cwd, config.brand.fontCssFile), 'utf8') : '';
  const logo = readLogo(config.brand.logo, cwd);
  const target =
    outFile ??
    join(resolve(cwd, config.releases.outDir), formatFileName(config.releases.fileName, { brand: config.brand.name, version }));
  mkdirSync(dirname(target), { recursive: true });

  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(renderReleaseHtml(data, { config, locale: labels, extraCss: fontCss, logo }), { waitUntil: 'load' });
    await page.pdf({
      path: target,
      preferCSSPageSize: true,
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate: renderFooter(data, { config, locale: labels }),
    });
  } finally {
    await browser.close();
  }
  return target;
};
