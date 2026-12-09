# Contributing

Issues and pull requests are welcome.

1. `npm install` and `npx playwright install chromium`.
2. Make the change. Keep the PDF template pure (data in, HTML out); rendering lives in `src/pdf/render.mjs`.
3. Add or update tests in `test/`. A new locale key needs an entry in every file under `src/pdf/locales/`; a test enforces this.
4. If the template changed visibly, regenerate the examples with `npm run example:pdf` and check every page by eye.
5. Before opening a PR, make these pass: `npm test`, `npm run type-check`, `npm run lint`.

Commit messages: a short imperative title in English, optional bullet list below.

Examples and fixtures must stay fictional: no real company, product or customer content.
