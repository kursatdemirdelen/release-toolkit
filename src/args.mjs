// Tiny argument parser: `--flag`, `--key value`, `--key=value` and positionals.

/**
 * @param {string[]} argv
 * @param {{ booleans?: string[], values?: string[] }} spec
 * @returns {{ positionals: string[], flags: Record<string, string | boolean> }}
 */
export const parseArgs = (argv, { booleans = [], values = [] } = {}) => {
  const positionals = [];
  /** @type {Record<string, string | boolean>} */
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      positionals.push(arg);
      continue;
    }
    const [name, inline] = arg.slice(2).split(/=(.*)/s);
    if (booleans.includes(name)) {
      flags[name] = true;
    } else if (values.includes(name)) {
      const value = inline ?? argv[++i];
      if (value === undefined) throw new Error(`--${name} needs a value`);
      flags[name] = value;
    } else {
      throw new Error(`Unknown option --${name}`);
    }
  }
  return { positionals, flags };
};
