import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptySummary, removeOrArchive } from '../src/helpers/cleanup.mjs';
import { minimalDocx } from '../src/helpers/docx.mjs';
import { ensureByName, findByName, nameKey, withPrefix } from '../src/helpers/idempotent.mjs';
import { assertLocalTarget } from '../src/helpers/local-guard.mjs';
import { assertMailpitUp, extractToken } from '../src/helpers/mailpit.mjs';
import { minimalPdf } from '../src/helpers/pdf.mjs';

const latin1 = (bytes: Uint8Array) => new TextDecoder('latin1').decode(bytes);

describe('idempotent helpers', () => {
  it('ensureByName returns only missing items, ignoring case and spacing', () => {
    const existing = [{ name: 'ZZ Job A' }];
    const wanted = [{ name: 'zz  job a ' }, { name: 'ZZ Job B' }];
    expect(ensureByName(existing, wanted)).toEqual([{ name: 'ZZ Job B' }]);
  });

  it('supports locale-aware matching (Turkish dotted İ)', () => {
    expect(ensureByName([{ name: 'İlan' }], [{ name: 'ilan' }], { locale: 'tr' })).toEqual([]);
    expect(nameKey('İlan', 'tr')).toBe('ilan');
  });

  it('findByName and withPrefix', () => {
    expect(findByName([{ name: 'A' }, { name: 'B' }], ' b ')).toEqual({ name: 'B' });
    expect(findByName([], 'x')).toBeUndefined();
    expect(withPrefix('Candidate', 'ZZ ')).toBe('ZZ Candidate');
    expect(withPrefix('ZZ Candidate', 'ZZ ')).toBe('ZZ Candidate');
  });
});

describe('assertLocalTarget', () => {
  it('rejects remote hosts', () => {
    expect(() => assertLocalTarget('https://api.example.com/api')).toThrow(/Only local targets/);
  });

  it('allows local hosts on any port by default', () => {
    expect(() => assertLocalTarget('https://localhost:7155/api')).not.toThrow();
    expect(() => assertLocalTarget('http://127.0.0.1:8025')).not.toThrow();
    expect(() => assertLocalTarget('http://[::1]:3000')).not.toThrow();
  });

  it('enforces an optional port allow-list', () => {
    expect(() => assertLocalTarget('http://localhost:9999', { ports: ['8025'] })).toThrow(/Only local targets/);
    expect(() => assertLocalTarget('http://localhost:8025', { ports: ['8025'] })).not.toThrow();
  });

  it('rejects a lookalike host', () => {
    expect(() => assertLocalTarget('http://localhost.evil.com:80')).toThrow();
  });
});

describe('removeOrArchive', () => {
  it('deletes when possible', async () => {
    const summary = emptySummary();
    const archive = vi.fn();
    expect(await removeOrArchive(summary, 'a', { remove: async () => {}, archive })).toBe('deleted');
    expect(archive).not.toHaveBeenCalled();
    expect(summary.done).toBe(1);
  });

  it('archives when delete fails', async () => {
    const summary = emptySummary();
    const outcome = await removeOrArchive(summary, 'a', {
      remove: async () => Promise.reject(new Error('405')),
      archive: async () => {},
    });
    expect(outcome).toBe('archived');
    expect(summary.done).toBe(1);
  });

  it('records the last error when both fail', async () => {
    const summary = emptySummary();
    const outcome = await removeOrArchive(summary, 'job 7', {
      remove: async () => Promise.reject(new Error('first')),
      archive: async () => Promise.reject(new Error('second')),
      explain: (error) => `failed: ${error.message}`,
    });
    expect(outcome).toBe('skipped');
    expect(summary).toEqual({ done: 0, skipped: ['job 7: failed: second'] });
  });

  it('skips with a reason when no action is given', async () => {
    const summary = emptySummary();
    expect(await removeOrArchive(summary, 'x', {})).toBe('skipped');
    expect(summary.skipped).toEqual(['x: no action available']);
  });
});

describe('mailpit', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('extractToken decodes the token of the matching link only', () => {
    const html = '<a href="http://x/verify-email?token=abc%2Bdef%3D">v</a><a href="http://x/reset?token=r%2F1">r</a>';
    expect(extractToken(html, /verify-email/)).toBe('abc+def=');
    expect(extractToken(html, /reset/)).toBe('r/1');
    expect(extractToken(html, /other/)).toBeNull();
    expect(extractToken(undefined, /x/)).toBeNull();
  });

  it('stops at an HTML-escaped ampersand', () => {
    expect(extractToken('<a href="http://x/verify-email?token=xyz&amp;utm=1">x</a>', /verify-email/)).toBe('xyz');
  });

  it('assertMailpitUp explains an unreachable Mailpit', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNREFUSED')));
    await expect(assertMailpitUp('http://localhost:8025')).rejects.toThrow(/Mailpit is unreachable/);
  });

  it('assertMailpitUp passes on a healthy answer and never calls remote hosts', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    await expect(assertMailpitUp('http://localhost:8025')).resolves.toBeUndefined();
    fetchMock.mockClear();
    await expect(assertMailpitUp('http://mail.example.com:8025')).rejects.toThrow(/Only local targets/);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('minimalPdf', () => {
  it('writes a valid PDF with a correct xref table', () => {
    const pdf = latin1(minimalPdf(['Jane Doe', 'Senior Engineer']));
    expect(pdf.startsWith('%PDF-1.4')).toBe(true);
    expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(pdf).toContain('(Jane Doe) Tj');
    const startxref = Number(/startxref\n(\d+)/.exec(pdf)?.[1]);
    expect(pdf.slice(startxref, startxref + 4)).toBe('xref');
    const offsets = [...pdf.matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
    expect(offsets).toHaveLength(5);
    offsets.forEach((offset, i) => expect(pdf.slice(offset).startsWith(`${i + 1} 0 obj`)).toBe(true));
  });

  it('strips accents and escapes parentheses and backslashes', () => {
    const pdf = latin1(minimalPdf(['Şükrü Öğüt (İş) ß', 'a\\b']));
    expect(pdf).toContain('(Sukru Ogut \\(Is\\) ss) Tj');
    expect(pdf).toContain('(a\\\\b) Tj');
  });
});

describe('minimalDocx', () => {
  it('writes a zip with three OOXML parts and a valid central directory', () => {
    const bytes = minimalDocx(['CV template', '{{FullName}}']);
    const text = latin1(bytes);
    expect(text.startsWith('PK\x03\x04')).toBe(true);
    for (const name of ['[Content_Types].xml', '_rels/.rels', 'word/document.xml']) expect(text).toContain(name);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const eocd = text.lastIndexOf('PK\x05\x06');
    expect(view.getUint16(eocd + 10, true)).toBe(3);
    const centralOffset = view.getUint32(eocd + 16, true);
    expect(text.slice(centralOffset, centralOffset + 4)).toBe('PK\x01\x02');
  });

  it('escapes XML and keeps UTF-8 text', () => {
    const xml = new TextDecoder().decode(minimalDocx(['A & <B>', 'Zoë']));
    expect(xml).toContain('<w:t xml:space="preserve">A &amp; &lt;B&gt;</w:t>');
    expect(xml).toContain('Zoë');
  });
});
