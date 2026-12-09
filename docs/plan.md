# release-toolkit: plan

Goal: turn a set of project-specific release tools into a generic, MIT-licensed toolkit.

## Scope

| # | Part | Generalised how | Out of scope |
|---|------|-----------------|--------------|
| 1 | Release-note PDF generator | JSON content + locale file + theme/brand config; Playwright renders an A4 PDF | Any real release content |
| 2 | Claude Code release skills (`release`, `sync-branches`, `ship-dev`) | Read branch names, tag format, optional compat step and PR rules from `release-toolkit.config.json`; English and Turkish variants | Company org/repo names, personal tone/commit rules (optional template only) |
| 3 | UI before/after screenshot script | Standalone: base URL, optional storage-state, viewport flags | Project-specific login/seed flow |
| 4 | Seed helpers | Only generic parts: idempotent by-name ensure, Mailpit token reader, local-target guard, cleanup (delete-or-archive), minimal PDF/DOCX generators | Domain data matrix, scenarios, API client of the source product |

## Configuration surface: `release-toolkit.config.json`

```json
{
  "brand": { "name": "Acme", "primaryColor": "#1f6bff", "darkColor": "#0b1530", "accentColor": "#10a37f", "fontFamily": "Inter, Arial, sans-serif" },
  "locale": "en",
  "releases": { "dir": "docs/releases", "outDir": ".release-toolkit", "fileName": "{brand}-Release-{version}.pdf" },
  "git": { "devBranch": "dev", "mainBranch": "main", "tagFormat": "v{version}", "mergeStrategy": "merge-commit" },
  "compat": { "enabled": false, "repo": "", "doc": "docs/versions.md" },
  "verify": ["npm run type-check", "npm run lint", "npm test", "npm run build"]
}
```

- Locale files live in `src/locales/<code>.json` (`en`, `tr`); `--locale` or config selects; a custom file path is also accepted.
- PDF content JSON can override any label via an optional `labels` object.
- Font is a CSS font stack from config; nothing is bundled.

## Layout

```
bin/release-toolkit.mjs      CLI (pdf | init | shot)
src/pdf/{template,render,config,locales}
src/shot/ui-shot.mjs
src/seed/*                   generic helpers
skills/{en,tr}/<skill>/SKILL.md   + install via `release-toolkit init`
examples/releases/1.2.0.json  (fictional)
test/*.test.ts
```

## Tasks

- [x] Scaffold repo, package.json, tsconfig (checkJs), eslint, vitest
- [x] PDF: config + locales + template + CLI + tests
- [x] Example content and sample PDF + screenshots in README
- [x] Skills (en/tr) + `init` command that copies them into `.claude/skills`
- [x] Shot script and seed helpers + tests
- [x] README, LICENSE, CONTRIBUTING, CHANGELOG, .gitignore
- [x] Privacy scan, verify (type-check, lint, test), commits
- [x] Ask the owner before creating the GitHub repo or pushing (approved, repo published)

## Decisions

- Name `release-toolkit`; skills named `release`, `sync-branches`, `ship-dev` (`prepare|publish` stages), same names in both languages.
- Real name only in `LICENSE` and `package.json` author; privacy scan allows it there and nowhere else.
- Commits use the GitHub no-reply address, not a personal e-mail.
- Examples live in `examples/en` and `examples/tr` (fictional "Acme Tasks"); sample PDFs are committed in `examples/output`.
- `commitRules` (free text) carries personal conventions such as language or attribution lines; nothing is hard-coded in the skills.
- Type-check runs `tsc` over JS with `checkJs`, with `noImplicitAny` off (untyped plain-JS helpers).
- Node >= 22.2 because the DOCX helper uses `zlib.crc32`.

## Deviations

- The source `seed/api.mjs`, `data.mjs`, `scenarios`, `session.mjs`, `index.mjs` and `config.mjs` (API client, domain matrix, credentials) are not ported; only generic parts became `src/helpers`.
- The source PDF helper did not escape parentheses (`'\$1'` string bug); fixed and now tested.
- Added `validate` command and `labels` override beyond the original scope.

## Phase 2: polish after publishing

Scope kept small on purpose; features wait for real feedback.

- [x] End-to-end trial in a throw-away project with a local bare remote: `init`, `validate`, `pdf`, then the git commands of `release` (prepare/publish) and `sync-branches`, and the push check of `ship-dev`. Found one real problem: generated PDFs showed up as untracked and would trip the skills' clean-tree check. Fixed: `init` now adds `.release-toolkit/` to `.gitignore`. `gh` steps (PR, Release) were not exercised.
- [x] GitHub Actions CI (type-check, lint, tests with Chromium) and README badges
- [x] Social preview image `docs/images/social-preview.png` (1280x640); GitHub has no API for setting it, so it is uploaded by hand in Settings
- [x] README demo GIF (`docs/images/demo.gif`, illustrative terminal recording rendered from the real command output)
- [x] CLI prints relative paths (also keeps local paths out of the GIF and screenshots)

Not planned for now: new locales or templates, web UI, npm publishing; revisit when issues ask for them.
