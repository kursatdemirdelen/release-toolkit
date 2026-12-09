import { describe, expect, it } from 'vitest';
import { assertLabel, normalizePath, slugFor } from '../src/shot/ui-shot.mjs';

describe('normalizePath', () => {
  it('adds a leading slash and accepts both styles', () => {
    expect(normalizePath('admin/jobs')).toBe('/admin/jobs');
    expect(normalizePath('/admin/jobs')).toBe('/admin/jobs');
    expect(normalizePath('admin\\jobs')).toBe('/admin/jobs');
  });

  it('undoes the Git Bash path conversion of "/admin"', () => {
    expect(normalizePath('C:/Program Files/Git/admin')).toBe('/admin');
    expect(normalizePath('C:/Program Files/Git')).toBe('/');
  });
});

describe('slugFor', () => {
  it('builds a file-name slug and falls back to home', () => {
    expect(slugFor('/admin/jobs/42')).toBe('admin-jobs-42');
    expect(slugFor('/')).toBe('home');
    expect(slugFor('/a?b=1&c=2')).toBe('a-b-1-c-2');
  });
});

describe('assertLabel', () => {
  it('accepts simple labels and rejects path-like ones', () => {
    expect(() => assertLabel('before')).not.toThrow();
    expect(() => assertLabel('after_2')).not.toThrow();
    expect(() => assertLabel('../x')).toThrow(/Invalid label/);
    expect(() => assertLabel('')).toThrow(/Invalid label/);
  });
});
