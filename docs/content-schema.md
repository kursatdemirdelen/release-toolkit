# Release content schema

Each release is one JSON file: `<releases.dir>/<version>.json` (default `docs/releases/1.2.0.json`). The file name must equal `version`.

| Field | Type | Description |
|---|---|---|
| `version` | `"1.2.0"` | Same as the file name; `X.Y.Z` with an optional `-suffix` |
| `date` | text | Cover badge, e.g. `"March 2027"` |
| `subtitle` | text | Line next to the badge |
| `title`, `lead` | text | Cover headline and intro paragraph |
| `stats` | array | `{ "label", "value" }` or `{ "label", "auto": "features" \| "improvements" \| "fixes" }`; `auto` counts the list. Four fit the cover grid |
| `audiences` | array | `{ "title", "items": [] }` cards, "who benefits"; three fit best |
| `features` | array | `{ "title", "description", "bullets": [], "tag"? }`; numbered 01, 02… automatically |
| `improvements`, `fixes` | array | `{ "text", "note"? }` |
| `next` | object, optional | `{ "label", "title", "text" }` highlighted box for what comes next |
| `rollout` | array, optional | Ordered rollout steps |
| `footerRight` | text | Right side of the page footer, e.g. `"Web 1.2.0 · Mobile 1.2.0"` |
| `labels` | object, optional | Overrides single locale strings for this release only |

`npx @kursatdemirdelen/release-toolkit notes 1.2.0` prints the same content as Markdown (lead, features, improvements, fixes, what is next; the audience cards and rollout order stay in the PDF). `npx @kursatdemirdelen/release-toolkit validate 1.2.0` checks a file without rendering it. Unknown fields are reported as errors, so a typo cannot silently drop a section.

## Writing tips

Write in the readers' language: screen names and benefits, no jargon, no commit language, no known gaps up front.

## Locales

`locale` in `release-toolkit.config.json` (or `--locale`) picks the fixed texts of the PDF (section titles, footer, badge). Built in: `en`, `tr`, `de`. For another language copy [`src/pdf/locales/en.json`](../src/pdf/locales/en.json), translate the values, and pass its path (`"locale": "locales/fr.json"`). Missing keys fall back to English; unknown keys are rejected. `{version}` and `{brand}` placeholders must stay.

## Theme

Unknown keys in `release-toolkit.config.json` are errors.

| Config key | Effect |
|---|---|
| `brand.name` | Footer and document title; file name via `{brand}` |
| `brand.logo` | Optional `.png` or `.svg` shown at the top of the cover, at most 34 × 170 px. The cover is dark, so use a light version |
| `brand.primaryColor` | Badge, numbers, bullets, tags (hex) |
| `brand.darkColor` | Cover background (hex) |
| `brand.accentColor` | Fixes dot (hex) |
| `brand.fontFamily` | CSS font stack. The font must be installed on the machine that renders, or loaded via `brand.fontCssFile` |
| `brand.fontCssFile` | Optional path to a CSS file with `@font-face` rules (e.g. fonts embedded as data URLs) |
