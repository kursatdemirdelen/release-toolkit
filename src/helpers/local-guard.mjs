// Safety guard for seed/cleanup scripts: refuse to talk to anything that is not a local dev service.

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Throws unless `url` points to a local host (and, when given, an allowed port).
 * @param {string} url
 * @param {{ ports?: string[] }} [options]  Empty or missing `ports` allows any port
 */
export const assertLocalTarget = (url, { ports } = {}) => {
  const { hostname, port } = new URL(url);
  const portAllowed = !ports || ports.length === 0 || ports.includes(port);
  if (!LOCAL_HOSTS.has(hostname) || !portAllowed) {
    throw new Error(`Only local targets are allowed, got ${hostname}${port ? `:${port}` : ''}`);
  }
};
