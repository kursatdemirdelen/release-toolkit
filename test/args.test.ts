import { describe, expect, it } from 'vitest';
import { parseArgs } from '../src/args.mjs';

const spec = { booleans: ['mobile'], values: ['locale'] };

describe('parseArgs', () => {
  it('splits positionals, boolean flags and value flags', () => {
    const { positionals, flags } = parseArgs(['1.2.0', '--locale', 'tr', '--mobile'], spec);
    expect(positionals).toEqual(['1.2.0']);
    expect(flags).toEqual({ locale: 'tr', mobile: true });
  });

  it('supports --key=value', () => {
    expect(parseArgs(['--locale=a=b'], spec).flags.locale).toBe('a=b');
  });

  it('throws for unknown options and missing values', () => {
    expect(() => parseArgs(['--nope'], spec)).toThrow(/Unknown option --nope/);
    expect(() => parseArgs(['--locale'], spec)).toThrow(/needs a value/);
  });
});
