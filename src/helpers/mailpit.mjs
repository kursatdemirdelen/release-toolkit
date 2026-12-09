// Read verification/reset tokens from a local Mailpit (https://mailpit.axllent.org) inbox.
import { assertLocalTarget } from './local-guard.mjs';

export const DEFAULT_MAILPIT_URL = 'http://localhost:8025';

export const MAILPIT_HINT =
  'Mailpit is unreachable or the expected e-mail did not arrive. Start Mailpit and point your app\'s SMTP settings at it.';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Decodes the `token` query value of the first link whose path matches `pathPattern`; null if none. */
export const extractToken = (html, pathPattern) => {
  const source = String.raw`${pathPattern.source}[^"'\s<>?]*\?token=([^"'&\s<>]+)`;
  const match = new RegExp(source).exec(String(html ?? ''));
  return match ? decodeURIComponent(match[1]) : null;
};

/** Throws a helpful error when Mailpit does not answer; only local URLs are allowed. */
export const assertMailpitUp = async (baseUrl = DEFAULT_MAILPIT_URL) => {
  assertLocalTarget(baseUrl);
  try {
    const res = await fetch(`${baseUrl}/api/v1/info`);
    if (!res.ok) throw new Error(String(res.status));
  } catch {
    throw new Error(MAILPIT_HINT);
  }
};

/**
 * Waits for a mail to `email` sent after `since` (ms epoch) and returns the token from the matching link.
 * @param {string} email
 * @param {{ since?: number, timeoutMs?: number, baseUrl?: string, pathPattern?: RegExp }} [options]
 */
export const waitForToken = async (
  email,
  { since = 0, timeoutMs = 30_000, baseUrl = DEFAULT_MAILPIT_URL, pathPattern = /verify-email/ } = {}
) => {
  assertLocalTarget(baseUrl);
  const deadline = Date.now() + timeoutMs;
  const query = new URLSearchParams({ query: `to:"${email}"`, limit: '5' });
  while (Date.now() < deadline) {
    const res = await fetch(`${baseUrl}/api/v1/search?${query}`);
    if (res.ok) {
      const { messages = [] } = await res.json();
      for (const message of messages) {
        if (Date.parse(message.Created) < since) continue;
        const detail = await fetch(`${baseUrl}/api/v1/message/${message.ID}`).then((r) => r.json());
        const token = extractToken(detail.HTML, pathPattern) ?? extractToken(detail.Text, pathPattern);
        if (token) return token;
      }
    }
    await sleep(1000);
  }
  throw new Error(MAILPIT_HINT);
};
