// Before/after UI screenshots for any web app that is already running.
// release-toolkit shot <path> <label> [--base-url URL] [--storage-state FILE] [--mobile] [--full]
import { existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadConfig } from '../pdf/config.mjs';

/**
 * Git Bash turns an argument like "/admin" into "C:/Program Files/Git/admin"; undo that.
 * Accepts "admin/jobs", "/admin/jobs" and Windows-style separators.
 */
export const normalizePath = (raw) =>
  '/' +
  String(raw)
    .replace(/^[A-Za-z]:[\\/].*?[\\/]Git(?=[\\/]|$)/i, '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '');

/** File-name slug for a route: "/admin/jobs" -> "admin-jobs", "/" -> "home". */
export const slugFor = (path) =>
  path
    .replace(/^\/+/, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'home';

/** Label is used in the file name, so keep it simple. */
export const assertLabel = (label) => {
  if (!/^[A-Za-z0-9_-]+$/.test(label ?? '')) throw new Error(`Invalid label "${label}" (letters, digits, - and _ only)`);
};

/**
 * @param {{ path: string, label: string, baseUrl?: string, storageState?: string, mobile?: boolean, full?: boolean,
 *   outDir?: string, channel?: string, loginPath?: string, cwd?: string }} options
 * @returns {Promise<string>} path of the PNG
 */
export const takeScreenshot = async (options) => {
  const cwd = options.cwd ?? process.cwd();
  const config = loadConfig({ cwd });
  assertLabel(options.label);
  const path = normalizePath(options.path);
  const baseUrl = options.baseUrl ?? process.env.SHOT_BASE_URL ?? config.shot.baseUrl;
  const storageState = options.storageState ? resolve(cwd, options.storageState) : undefined;
  if (storageState && !existsSync(storageState)) throw new Error(`Storage state file not found: ${storageState}`);

  const outDir = resolve(cwd, options.outDir ?? config.shot.outDir);
  mkdirSync(outDir, { recursive: true });
  const out = join(outDir, `${slugFor(path)}${options.mobile ? '-mobile' : ''}-${options.label}.png`);

  const { chromium } = await import('playwright');
  const browser = await chromium.launch(options.channel ? { channel: options.channel } : {});
  try {
    const context = await browser.newContext({
      storageState,
      ignoreHTTPSErrors: true,
      viewport: options.mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      deviceScaleFactor: options.mobile ? 2 : 1,
    });
    const page = await context.newPage();
    const url = new URL(path, baseUrl).toString();
    try {
      await page.goto(url, { waitUntil: 'load' });
    } catch (error) {
      throw new Error(`Could not open ${url} (is the dev server running?): ${error.message.split('\n')[0]}`);
    }
    // Dev servers keep sockets open; a networkidle timeout is fine.
    await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {});
    await page.waitForTimeout(300);

    if (options.loginPath && new URL(page.url()).pathname.startsWith(options.loginPath)) {
      throw new Error(`Redirected to ${options.loginPath}: the stored session is missing or expired`);
    }
    await page.screenshot({ path: out, fullPage: Boolean(options.full) });
  } finally {
    await browser.close();
  }
  return out;
};
