# release-toolkit

[![CI](https://github.com/kursatdemirdelen/release-toolkit/actions/workflows/ci.yml/badge.svg)](https://github.com/kursatdemirdelen/release-toolkit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

![init, validate and pdf in a terminal](docs/images/demo.gif)

Release-note PDFs from JSON, Claude Code skills for a dev → main release flow, and a few small dev helpers. Project-independent, configured with one JSON file.

| Part | What you get |
|---|---|
| **Release-note PDF** | A4 PDF from a JSON file: cover with stats, "who benefits" cards, numbered features, improvements, fixes, what is next. English and Turkish built in, any language via a locale file; brand colors, name and font are configurable |
| **Claude Code skills** | `/release` (prepare → PR → tag → GitHub Release), `/sync-branches` (align main and dev after a merge), `/ship-dev` (verify, commit, push). English and Turkish variants, driven by the same config |
| **Helpers** | `shot` (before/after UI screenshots of a running app) and small dependency-free building blocks for local seed scripts (idempotent by-name matching, Mailpit token reader, local-only guard, delete-or-archive cleanup, minimal PDF and DOCX fixtures) |

## Preview

| Page 1 | Page 2 |
|---|---|
| ![Release note, page 1](docs/images/release-en-1.png) | ![Release note, page 2](docs/images/release-en-2.png) |

Turkish locale with another theme (`examples/tr`):

![Turkish release note](docs/images/release-tr-1.png)

The PDFs are in [`examples/output`](examples/output); the content is entirely fictional.

## Quick start

Requires Node.js 22.2 or newer.

```bash
npm install --save-dev github:kursatdemirdelen/release-toolkit   # until it is on npm
npx playwright install chromium                          # once, for PDF and screenshots
npx @kursatdemirdelen/release-toolkit init --lang en                       # skills, release-toolkit.config.json, .gitignore entry
```

Write `docs/releases/1.0.0.json` (copy [`examples/en/releases/1.2.0.json`](examples/en/releases/1.2.0.json)), then:

```bash
npx @kursatdemirdelen/release-toolkit validate 1.0.0
npx @kursatdemirdelen/release-toolkit pdf 1.0.0            # -> .release-toolkit/<Brand>-Release-1.0.0.pdf
npx @kursatdemirdelen/release-toolkit pdf 1.0.0 --locale tr
```

Try the bundled examples without installing anything into a project:

```bash
git clone https://github.com/kursatdemirdelen/release-toolkit && cd release-toolkit
npm install && npx playwright install chromium
npm run example:pdf
```

## Configuration

`release-toolkit.config.json` in the repository root; every key is optional.

```json
{
  "brand": {
    "name": "Acme Tasks",
    "primaryColor": "#6d4aff",
    "darkColor": "#17123a",
    "accentColor": "#0fa47f",
    "fontFamily": "\"Segoe UI\", Arial, sans-serif",
    "fontCssFile": ""
  },
  "locale": "en",
  "releases": { "dir": "docs/releases", "outDir": ".release-toolkit", "fileName": "{brand}-Release-{version}.pdf" },
  "git": {
    "devBranch": "dev",
    "mainBranch": "main",
    "tagFormat": "v{version}",
    "mergeStrategy": "merge-commit",
    "commitRules": []
  },
  "compat": { "enabled": false, "repo": "", "doc": "docs/versions.md" },
  "verify": ["npm run type-check", "npm run lint", "npm test", "npm run build"],
  "shot": { "baseUrl": "http://localhost:3000", "outDir": ".release-toolkit/shots" }
}
```

- `git.commitRules` is free text the skills follow literally, e.g. `["Write commit messages in English", "No prefix like feat:"]`. This is where personal or team conventions live.
- `compat` turns on an optional step in `/release prepare`: before a release it checks that a version of another repository (for example a backend) is already published, using `gh release list -R <compat.repo>`.
- Content schema, locales and theme details: [`docs/content-schema.md`](docs/content-schema.md).

## Skills

`release-toolkit init` copies three skills into `.claude/skills/` (`--lang en` or `--lang tr`, `--skills-dir` to change the folder, `--force` to overwrite):

| Command | Does |
|---|---|
| `/release 1.4.0 prepare` | Checks the start state, groups commits, proposes the version, verifies, writes the release-note PDF for approval, makes the prepare commit, opens the dev → main PR |
| `/release 1.4.0 publish` | After the PR is merged: annotated tag on main, GitHub Release, branches aligned |
| `/sync-branches [PR]` | Fast-forwards local main and dev after a merge, deletes merged local branches |
| `/ship-dev [note]` | Runs verification, makes one commit, pushes to dev |

They need `git`, the [GitHub CLI](https://cli.github.com) (`gh`) and, for PDFs, this package.

## Screenshots

```bash
npx @kursatdemirdelen/release-toolkit shot admin/jobs before --base-url http://localhost:3000
# ...change the UI...
npx @kursatdemirdelen/release-toolkit shot admin/jobs after
npx @kursatdemirdelen/release-toolkit shot / before --mobile --storage-state auth/user.json --login-path /login
```

Output: `.release-toolkit/shots/<route>-<label>.png`. Options: `--full` (full page), `--mobile` (390 px, 2x), `--storage-state` (Playwright session file), `--login-path` (fail clearly when redirected to the login page), `--channel chrome` (use installed Chrome).

## Helpers

Importable from `@kursatdemirdelen/release-toolkit/src/helpers/*.mjs`: `idempotent` (`ensureByName`, `findByName`, `withPrefix`), `local-guard` (`assertLocalTarget`), `cleanup` (`removeOrArchive`), `mailpit` (`waitForToken`, `extractToken`, `assertMailpitUp`), `pdf` (`minimalPdf`) and `docx` (`minimalDocx`).

## Development

```bash
npm test          # vitest, includes a real Chromium PDF render
npm run type-check
npm run lint
```

See [CONTRIBUTING.md](CONTRIBUTING.md). License: [MIT](LICENSE).
