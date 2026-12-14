// HTML template for the release-note PDF. Pure functions: content JSON + config + locale -> HTML.
// Turning HTML into a PDF happens in render.mjs (Playwright). Design lives here, content in JSON.
import { DEFAULT_CONFIG } from './config.mjs';
import { fill, loadLocale, LOCALE_KEYS } from './locales.mjs';

const AUDIENCE_ICONS = ['▣', '◉', '⛨'];
const AUTO_STATS = ['features', 'improvements', 'fixes'];

export const escapeHtml = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const isNonEmptyString = (value) => typeof value === 'string' && value.trim() !== '';
const isNonEmptyArray = (value) => Array.isArray(value) && value.length > 0;

const FIELDS = ['version', 'date', 'subtitle', 'title', 'lead', 'footerRight', 'stats', 'audiences', 'features', 'improvements', 'fixes', 'next', 'rollout', 'labels'];
const ITEM_FIELDS = {
  stats: ['label', 'value', 'auto'],
  audiences: ['title', 'items'],
  features: ['title', 'description', 'bullets', 'tag'],
  improvements: ['text', 'note'],
  fixes: ['text', 'note'],
};

/** A misspelled optional field would otherwise drop out of the PDF without a word. */
const unknownFields = (data) => {
  const check = (value, known, prefix) =>
    Object.keys(value && typeof value === 'object' ? value : {})
      .filter((key) => !known.includes(key))
      .map((key) => `unknown field "${prefix}${key}"`);
  return [
    ...check(data, FIELDS, ''),
    ...Object.entries(ITEM_FIELDS).flatMap(([list, known]) =>
      (Array.isArray(data[list]) ? data[list] : []).flatMap((item, i) => check(item, known, `${list}[${i}].`)),
    ),
    ...check(data.next, ['label', 'title', 'text'], 'next.'),
    ...check(data.labels, LOCALE_KEYS, 'labels.'),
  ];
};

/** Collects missing, wrong or unknown fields; an empty array means the content is valid. */
export const validateRelease = (data) => {
  if (!data || typeof data !== 'object') return ['Release data must be an object'];
  const errors = unknownFields(data);

  for (const key of ['version', 'date', 'subtitle', 'title', 'lead', 'footerRight']) {
    if (!isNonEmptyString(data[key])) errors.push(`"${key}" must not be empty`);
  }
  if (!isNonEmptyArray(data.stats)) errors.push('"stats" needs at least one item');
  (data.stats ?? []).forEach((stat, i) => {
    if (!isNonEmptyString(stat?.label)) errors.push(`stats[${i}].label must not be empty`);
    const hasValue = stat?.value !== undefined && stat?.value !== '';
    const hasAuto = AUTO_STATS.includes(stat?.auto);
    if (!hasValue && !hasAuto) errors.push(`stats[${i}] needs "value" or a valid "auto"`);
  });
  if (!isNonEmptyArray(data.audiences)) errors.push('"audiences" needs at least one item');
  (data.audiences ?? []).forEach((a, i) => {
    if (!isNonEmptyString(a?.title)) errors.push(`audiences[${i}].title must not be empty`);
    if (!isNonEmptyArray(a?.items)) errors.push(`audiences[${i}].items must not be empty`);
  });
  if (!isNonEmptyArray(data.features)) errors.push('"features" needs at least one item');
  (data.features ?? []).forEach((f, i) => {
    if (!isNonEmptyString(f?.title)) errors.push(`features[${i}].title must not be empty`);
    if (!isNonEmptyString(f?.description)) errors.push(`features[${i}].description must not be empty`);
    if (!isNonEmptyArray(f?.bullets)) errors.push(`features[${i}].bullets must not be empty`);
  });
  for (const key of ['improvements', 'fixes']) {
    if (!isNonEmptyArray(data[key])) errors.push(`"${key}" needs at least one item`);
    (data[key] ?? []).forEach((item, i) => {
      if (!isNonEmptyString(item?.text)) errors.push(`${key}[${i}].text must not be empty`);
    });
  }
  if (data.next) {
    for (const key of ['label', 'title', 'text']) {
      if (!isNonEmptyString(data.next[key])) errors.push(`next.${key} must not be empty`);
    }
  }
  if (data.labels !== undefined && (typeof data.labels !== 'object' || data.labels === null)) {
    errors.push('"labels" must be an object');
  }
  return errors;
};

/** Cover statistics: a fixed value or an automatic count from one of the lists. */
export const resolveStats = (data) =>
  data.stats.map((stat) => ({
    value: stat.auto ? data[stat.auto].length : stat.value,
    label: stat.label,
  }));

const renderBullets = (items) =>
  `<div class="bul">${items.map((text) => `<div>${escapeHtml(text)}</div>`).join('')}</div>`;

const renderFeature = (feature, index) => `
      <div class="fi">
        <div class="num">${String(index + 1).padStart(2, '0')}</div>
        <div class="fb">
          <h4>${escapeHtml(feature.title)}${feature.tag ? ` <span class="tag">${escapeHtml(feature.tag)}</span>` : ''}</h4>
          <p>${escapeHtml(feature.description)}</p>
          ${renderBullets(feature.bullets)}
        </div>
      </div>`;

const renderListItem = (item) =>
  `<div class="it">${escapeHtml(item.text)}${item.note ? `<small>${escapeHtml(item.note)}</small>` : ''}</div>`;

const renderAudience = (audience, index) => `
      <div class="card">
        <h3><span class="ico">${AUDIENCE_ICONS[index % AUDIENCE_ICONS.length]}</span>${escapeHtml(audience.title)}</h3>
        <ul>${audience.items.map((text) => `<li>${escapeHtml(text)}</li>`).join('')}</ul>
      </div>`;

const renderNext = (data, t) => {
  const rollout = Array.isArray(data.rollout) ? data.rollout : [];
  const left = data.next
    ? `<div class="nx accent">
        <div class="eyebrow">${escapeHtml(data.next.label)}</div>
        <h3>${escapeHtml(data.next.title)}</h3>
        <p>${escapeHtml(data.next.text)}</p>
      </div>`
    : '';
  const right = rollout.length
    ? `<div class="nx white">
        <div class="eyebrow">${escapeHtml(t.rolloutEyebrow)}</div>
        <h3>${escapeHtml(t.rolloutTitle)}</h3>
        <ol class="steps">${rollout.map((text, i) => `<li><b>${i + 1}</b><span>${escapeHtml(text)}</span></li>`).join('')}</ol>
      </div>`
    : '';
  if (!left && !right) return '';
  return `
  <div class="section keep">
    <div class="eyebrow">${escapeHtml(t.nextEyebrow)}</div>
    <h2>${escapeHtml(t.nextTitle)}</h2>
    <div class="next">${left}${right}</div>
  </div>`;
};

/** Theme variables come from config; values are validated in validateConfig. */
const renderStyle = (brand) => `
  @page { size: A4; margin: 14mm 0 16mm; }
  @page :first { margin: 0 0 16mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --dark: ${brand.darkColor}; --dark2: color-mix(in srgb, ${brand.darkColor} 88%, white);
    --ink: #0f1a33; --muted: #5a6784; --line: #e6eaf2;
    --primary: ${brand.primaryColor}; --primarySoft: color-mix(in srgb, ${brand.primaryColor} 12%, white);
    --accent: ${brand.accentColor};
    --warm: #fff0dc; --warmInk: #b86b00;
  }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: ${brand.fontFamily}; color: var(--ink); font-size: 10.5px; line-height: 1.45; }
  .hero { background: var(--dark); color: #fff; padding: 28px 40px 24px; }
  .logo { display: block; max-height: 34px; max-width: 170px; margin-bottom: 18px; }
  .chips { display: flex; gap: 8px; align-items: center; font-size: 9px; }
  .chip { padding: 5px 12px; border-radius: 99px; font-weight: 600; }
  .chip.primary { background: var(--primary); }
  .chip.line { border: 1px solid rgba(255,255,255,.28); color: #e6ecff; }
  .chips .sub { color: rgba(255,255,255,.62); }
  h1 { font-size: 32px; line-height: 1.12; margin: 20px 0 14px; font-weight: 700; letter-spacing: -.5px; max-width: 430px; }
  .lead { color: rgba(255,255,255,.72); font-size: 11.5px; max-width: 470px; line-height: 1.6; }
  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 18px; }
  .stat { background: var(--dark2); border: 1px solid rgba(255,255,255,.14); border-radius: 10px; padding: 14px 14px 12px; }
  .stat b { font-size: 24px; font-weight: 700; display: block; line-height: 1.1; }
  .stat span { color: rgba(255,255,255,.62); font-size: 9px; }
  .section { padding: 20px 40px 0; }
  .keep { break-inside: avoid; }
  .eyebrow { color: var(--primary); font-size: 8px; font-weight: 700; letter-spacing: 1.6px; text-transform: uppercase; }
  h2 { font-size: 18px; margin: 5px 0 12px; letter-spacing: -.2px; }
  .cols3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
  .card { border: 1px solid var(--line); border-radius: 12px; padding: 16px 16px 8px; background: #fff; break-inside: avoid; }
  .card h3 { font-size: 12px; display: flex; align-items: center; gap: 9px; margin-bottom: 12px; }
  .ico { width: 24px; height: 24px; border-radius: 7px; background: var(--primarySoft); color: var(--primary); display: inline-flex; align-items: center; justify-content: center; font-size: 12px; }
  .card ul { list-style: none; }
  .card li { position: relative; padding-left: 12px; margin-bottom: 7px; color: #3d4a68; font-size: 10px; }
  .card li::before { content: ""; position: absolute; left: 0; top: 5px; width: 4px; height: 4px; border-radius: 50%; background: var(--primary); }
  .fwrap { border: 1px solid var(--line); border-radius: 12px; overflow: hidden; }
  .fi { display: flex; gap: 16px; padding: 12px 18px; border-top: 1px solid var(--line); break-inside: avoid; }
  .fi:first-child { border-top: 0; }
  .num { flex: none; width: 26px; height: 26px; border-radius: 7px; background: var(--primarySoft); color: var(--primary); font-size: 9px; font-weight: 700; display: flex; align-items: center; justify-content: center; margin-top: 2px; }
  .fb { flex: 1; }
  .fb h4 { font-size: 12.5px; display: flex; align-items: center; gap: 8px; }
  .tag { font-size: 7.5px; background: var(--primarySoft); color: var(--primary); padding: 2px 7px; border-radius: 5px; font-weight: 600; }
  .fb p { color: var(--muted); margin: 2px 0 7px; font-size: 10px; max-width: 440px; }
  .bul { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 22px; }
  .bul div { position: relative; padding-left: 12px; color: #26334f; font-size: 9.8px; }
  .bul div::before { content: ""; position: absolute; left: 0; top: 4px; width: 5px; height: 5px; background: var(--primary); transform: rotate(45deg); }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; align-items: start; }
  .lst { border: 1px solid var(--line); border-radius: 12px; padding: 16px 18px 6px; break-inside: avoid; }
  .lst h3 { font-size: 12.5px; display: flex; align-items: center; gap: 7px; margin-bottom: 8px; }
  .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--primary); display: inline-block; }
  .dot.g { background: var(--accent); }
  .lst .it { padding: 6px 0; border-top: 1px solid var(--line); font-size: 10px; }
  .lst .it:first-of-type { border-top: 0; }
  .lst .it small { display: block; color: var(--muted); font-size: 8.8px; margin-top: 1px; }
  .next { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; align-items: start; }
  .nx { border-radius: 12px; padding: 14px 16px; }
  .nx.accent { background: var(--warm); }
  .nx.accent .eyebrow { color: var(--warmInk); }
  .nx.white { border: 1px solid var(--line); }
  .nx h3 { font-size: 13px; margin: 6px 0 6px; }
  .nx p { color: #5a5030; font-size: 10px; }
  .steps { list-style: none; margin-top: 8px; }
  .steps li { display: flex; gap: 10px; align-items: flex-start; margin-bottom: 9px; font-size: 10px; color: #26334f; }
  .steps b { flex: none; width: 18px; height: 18px; border-radius: 50%; background: var(--primarySoft); color: var(--primary); font-size: 8.5px; display: flex; align-items: center; justify-content: center; }
`;

const resolveLabels = (data, locale) => ({ ...locale, ...(data.labels ?? {}) });

/**
 * @param {any} data  Release content (see docs/content-schema.md)
 * @param {{ config?: import('./config.mjs').ToolkitConfig, locale?: Record<string, string>, extraCss?: string, logo?: string }} [options]  `logo` is a data URI
 */
export const renderReleaseHtml = (data, { config = DEFAULT_CONFIG, locale = loadLocale('en'), extraCss = '', logo = '' } = {}) => {
  const errors = validateRelease(data);
  if (errors.length) throw new Error(`Invalid release data:\n- ${errors.join('\n- ')}`);

  const t = resolveLabels(data, locale);
  const stats = resolveStats(data);
  const brand = config.brand;
  return `<!DOCTYPE html>
<html lang="${escapeHtml(t.htmlLang)}">
<head>
<meta charset="utf-8">
<title>${escapeHtml(fill(t.titleTag, { brand: brand.name, version: data.version }))}</title>
<style>${extraCss}${renderStyle(brand)}</style>
</head>
<body>
  <div class="hero">
    ${logo ? `<img class="logo" src="${escapeHtml(logo)}" alt="${escapeHtml(brand.name)}">` : ''}
    <div class="chips"><span class="chip primary">${escapeHtml(fill(t.releaseChip, { version: data.version }))}</span><span class="chip line">${escapeHtml(data.date)}</span><span class="sub">${escapeHtml(data.subtitle)}</span></div>
    <h1>${escapeHtml(data.title)}</h1>
    <p class="lead">${escapeHtml(data.lead)}</p>
    <div class="stats">${stats.map((s) => `<div class="stat"><b>${escapeHtml(s.value)}</b><span>${escapeHtml(s.label)}</span></div>`).join('')}</div>
  </div>

  <div class="section">
    <div class="eyebrow">${escapeHtml(t.audiencesEyebrow)}</div>
    <h2>${escapeHtml(t.audiencesTitle)}</h2>
    <div class="cols3">${data.audiences.map(renderAudience).join('')}</div>
  </div>

  <div class="section">
    <div class="eyebrow">${escapeHtml(t.featuresEyebrow)}</div>
    <h2>${escapeHtml(t.featuresTitle)}</h2>
    <div class="fwrap">${data.features.map(renderFeature).join('')}
    </div>
  </div>

  <div class="section keep">
    <div class="eyebrow">${escapeHtml(t.listsEyebrow)}</div>
    <h2>${escapeHtml(t.listsTitle)}</h2>
    <div class="two">
      <div class="lst">
        <h3><span class="dot"></span>${escapeHtml(t.improvements)}</h3>
        ${data.improvements.map(renderListItem).join('')}
      </div>
      <div class="lst">
        <h3><span class="dot g"></span>${escapeHtml(t.fixes)}</h3>
        ${data.fixes.map(renderListItem).join('')}
      </div>
    </div>
  </div>
${renderNext(data, t)}
</body>
</html>
`;
};

/** Page footer (Playwright footerTemplate): full page width, side margins set by hand. */
export const renderFooter = (data, { config = DEFAULT_CONFIG, locale = loadLocale('en') } = {}) => {
  const t = resolveLabels(data, locale);
  const left = fill(t.footerLeft, { brand: config.brand.name, version: data.version });
  return `
<div style="width:100%;padding:0 40px;font-family:${escapeHtml(config.brand.fontFamily)};font-size:8.5px;color:#5a6784;display:flex;justify-content:space-between;">
  <span>${escapeHtml(left)}</span>
  <span>${escapeHtml(data.footerRight)}</span>
</div>`;
};
