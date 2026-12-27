import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, mergeConfig } from '../src/pdf/config.mjs';
import { loadLocale } from '../src/pdf/locales.mjs';
import { escapeHtml, renderFooter, renderReleaseHtml, resolveStats, validateRelease } from '../src/pdf/template.mjs';

type Feature = { title: string; description: string; bullets: string[]; tag?: string };

const baseRelease = () => ({
  version: '9.9.9',
  date: 'January 2027',
  subtitle: 'Web app and server together',
  title: 'Title',
  lead: 'Intro',
  stats: [
    { auto: 'features', label: 'features' },
    { value: '5000', label: 'limit' },
    { auto: 'improvements', label: 'improvements' },
    { auto: 'fixes', label: 'fixes' },
  ],
  audiences: [{ title: 'Teams', items: ['Item'] }],
  features: [{ title: 'Feature', description: 'Description', bullets: ['Sub item', 'Second'] }] as Feature[],
  improvements: [{ text: 'Improvement', note: 'Note' }, { text: 'Second improvement' }],
  fixes: [{ text: 'Fix' }],
  footerRight: 'Web v9.9.9',
});

describe('escapeHtml', () => {
  it('escapes HTML special characters', () => {
    expect(escapeHtml('<b>"A" & B</b>')).toBe('&lt;b&gt;&quot;A&quot; &amp; B&lt;/b&gt;');
  });
});

describe('validateRelease', () => {
  it('accepts complete data', () => {
    expect(validateRelease(baseRelease())).toEqual([]);
  });

  it('names missing fields', () => {
    const errors = validateRelease({ ...baseRelease(), title: '', features: [] });
    expect(errors).toContain('"title" must not be empty');
    expect(errors).toContain('"features" needs at least one item');
  });

  it('needs value or a valid auto in stats', () => {
    const data = { ...baseRelease(), stats: [{ label: 'x' }, { auto: 'unknown', label: 'y' }] };
    expect(validateRelease(data)).toHaveLength(2);
  });

  it('checks nested feature and audience fields', () => {
    const data = {
      ...baseRelease(),
      audiences: [{ title: '', items: [] }],
      features: [{ title: 'A', description: '', bullets: [] }],
    };
    expect(validateRelease(data)).toEqual([
      'audiences[0].title must not be empty',
      'audiences[0].items must not be empty',
      'features[0].description must not be empty',
      'features[0].bullets must not be empty',
    ]);
  });

  it('checks the optional next block and labels', () => {
    const errors = validateRelease({ ...baseRelease(), next: { label: 'x' }, labels: 'nope' });
    expect(errors).toContain('next.title must not be empty');
    expect(errors).toContain('next.text must not be empty');
    expect(errors).toContain('"labels" must be an object');
  });

  it('rejects non-objects', () => {
    expect(validateRelease(null)).toEqual(['Release data must be an object']);
  });
});

describe('resolveStats', () => {
  it('counts auto stats from the lists and keeps fixed values', () => {
    const values = resolveStats(baseRelease()).map((s: { value: unknown }) => s.value);
    expect(values).toEqual([1, '5000', 2, 1]);
  });
});

describe('renderReleaseHtml', () => {
  it('numbers features 01, 02 and escapes text', () => {
    const data = baseRelease();
    data.features = [
      { title: 'A <script>', description: 'd', bullets: ['x'] },
      { title: 'B', description: 'd', bullets: ['y'], tag: 'Beta' },
    ];
    const html = renderReleaseHtml(data);
    expect(html).toContain('<div class="num">01</div>');
    expect(html).toContain('<div class="num">02</div>');
    expect(html).toContain('A &lt;script&gt;');
    expect(html).not.toContain('<script>');
    expect(html).toContain('<span class="tag">Beta</span>');
  });

  it('writes <small> only for items with a note', () => {
    const html = renderReleaseHtml(baseRelease());
    expect(html).toContain('<small>Note</small>');
    expect(html.match(/<small>/g)).toHaveLength(1);
  });

  it('skips the "next" section without next and rollout', () => {
    expect(renderReleaseHtml(baseRelease())).not.toContain('What is next');
  });

  it('writes the "next" section with next and rollout', () => {
    const html = renderReleaseHtml({
      ...baseRelease(),
      next: { label: 'Coming next', title: 'Bulk import', text: 'Text' },
      rollout: ['Server first', 'Then web'],
    });
    expect(html).toContain('What is next');
    expect(html).toContain('<b>2</b><span>Then web</span>');
  });

  it('throws on invalid data', () => {
    expect(() => renderReleaseHtml({ ...baseRelease(), lead: '' })).toThrow(/"lead" must not be empty/);
  });

  it('applies brand colors, font and name from the config', () => {
    const config = mergeConfig(DEFAULT_CONFIG, {
      brand: { name: 'Acme', primaryColor: '#ff0066', darkColor: '#101010', fontFamily: 'Georgia, serif' },
    });
    const html = renderReleaseHtml(baseRelease(), { config });
    expect(html).toContain('--primary: #ff0066');
    expect(html).toContain('--dark: #101010');
    expect(html).toContain('font-family: Georgia, serif');
    expect(html).toContain('<title>Acme release 9.9.9</title>');
  });

  it('uses the Turkish locale for labels and html lang', () => {
    const html = renderReleaseHtml(baseRelease(), { locale: loadLocale('tr') });
    expect(html).toContain('<html lang="tr">');
    expect(html).toContain('Sürüm 9.9.9');
    expect(html).toContain('Kim kazanıyor');
    expect(html).not.toContain('Who benefits');
  });

  it('uses German labels and the release version for the built-in de locale', () => {
    const html = renderReleaseHtml(baseRelease(), { locale: loadLocale('de') });
    expect(html).toContain('<html lang="de">');
    expect(html).toContain('Version 9.9.9');
    expect(html).toContain('Wer profitiert');
    expect(html).not.toContain('Who benefits');
  });

  it('lets the content override single labels', () => {
    const html = renderReleaseHtml({ ...baseRelease(), labels: { fixes: 'Bug fixes' } });
    expect(html).toContain('Bug fixes');
  });

  it('injects extra CSS before the theme (for @font-face)', () => {
    const html = renderReleaseHtml(baseRelease(), { extraCss: '@font-face{font-family:X;}' });
    expect(html).toContain('<style>@font-face{font-family:X;}');
  });
});

describe('renderFooter', () => {
  it('contains brand, version and the right-hand text', () => {
    const config = mergeConfig(DEFAULT_CONFIG, { brand: { name: 'Acme' } });
    const footer = renderFooter(baseRelease(), { config });
    expect(footer).toContain('Acme · Release 9.9.9 notes');
    expect(footer).toContain('Web v9.9.9');
  });

  it('keeps quoted font names inside the style attribute valid', () => {
    const footer = renderFooter(baseRelease());
    expect(footer).toContain('font-family:&quot;Segoe UI&quot;');
    expect(footer).not.toMatch(/style="[^"]*"Segoe/);
  });
});
