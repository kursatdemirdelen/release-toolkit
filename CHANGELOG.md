# Changelog

## 0.3.1

- README, npm description and keywords lead with the Claude Code release skills; no code changes
- Demo GIF and social preview image show the `/release` flow

## 0.3.0

- New `notes <version>` command: Markdown for a GitHub Release or changelog from the same JSON as the PDF; `/release publish` uses it
- **Breaking:** the dev helpers (`src/helpers/*`: seed utilities, Mailpit token reader, minimal PDF and DOCX generators) are removed; the project focuses on release notes

## 0.2.0

- **Breaking:** unknown keys in the config and unknown fields in release files are errors instead of being ignored
- `validate` and `pdf` show their usage when the version is missing; `pdf` also accepts `--lang`
- CI runs on Linux, Windows and macOS
- Optional `brand.logo` (PNG or SVG) on the PDF cover
- `init` writes a sample `1.0.0.json` when the project has no release notes yet
- `init` prints the next steps (thanks @anushkasingh-commits)
- `--version` / `-v` flag (thanks @ashenthefox)

## 0.1.2

- npm page links to the repository, homepage and issue tracker
- Demo GIF and social preview image show the scoped package name

## 0.1.1

- Package renamed to `@kursatdemirdelen/release-toolkit` (the unscoped name on npm belongs to another project); docs and skills use the scoped name with `npx`
- `init` adds `.release-toolkit/` to `.gitignore` so the skills' clean-tree check is not tripped by generated PDFs
- CLI prints paths relative to the working directory
- GitHub Actions CI (type-check, lint, tests), demo GIF and social preview image

## 0.1.0

- Release-note PDF generator: JSON content, English and Turkish locales, configurable brand colors, name and font
- `release-toolkit` CLI: `pdf`, `validate`, `init`, `shot`
- Claude Code skills `release`, `sync-branches`, `ship-dev` in English and Turkish
- Helpers: idempotent by-name matching, local-only guard, delete-or-archive cleanup, Mailpit token reader, minimal PDF and DOCX generators
