// Turns release content JSON into Markdown for a GitHub Release or a changelog.
// Audiences and the rollout order are left out: they belong to the PDF.

const section = (title, body) => `### ${title}\n\n${body}\n`;

const renderFeature = (feature) =>
  [
    `- **${feature.title}**${feature.tag ? ` \`${feature.tag}\`` : ''}: ${feature.description}`,
    ...feature.bullets.map((bullet) => `  - ${bullet}`),
  ].join('\n');

const renderItem = (item) => `- ${item.text}${item.note ? ` (${item.note})` : ''}`;

/**
 * @param {any} data  Validated release content
 * @param {{ locale: Record<string, string> }} options  Headings come from the locale and `data.labels`
 * @returns {string}
 */
export const renderReleaseMarkdown = (data, { locale }) => {
  const t = { ...locale, ...(data.labels ?? {}) };
  const parts = [
    `${data.lead}\n`,
    section(t.featuresEyebrow, data.features.map(renderFeature).join('\n')),
    section(t.improvements, data.improvements.map(renderItem).join('\n')),
    section(t.fixes, data.fixes.map(renderItem).join('\n')),
  ];
  if (data.next) parts.push(section(t.nextEyebrow, `**${data.next.title}**: ${data.next.text}`));
  return parts.join('\n');
};
