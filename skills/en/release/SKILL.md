---
name: release
description: Cut a release. "prepare" readies the version on the dev branch and opens the dev-to-main PR; "publish" tags main and creates the GitHub Release after the PR is merged.
disable-model-invocation: true
argument-hint: "[X.Y.Z] [prepare|publish]"
---

Arguments: $ARGUMENTS. If no stage is given, use `prepare`.

First read `release-toolkit.config.json` in the repo root (missing keys fall back to the defaults below) and use these values everywhere:

| Key | Default | Used for |
|---|---|---|
| `git.devBranch` / `git.mainBranch` | `dev` / `main` | Source and target branches |
| `git.tagFormat` | `v{version}` | Tag name |
| `git.mergeStrategy` | `merge-commit` | How the release PR must be merged |
| `git.commitRules` | `[]` | Extra commit-message rules, follow them literally |
| `compat.enabled`, `compat.repo`, `compat.doc` | `false`, `""`, `docs/versions.md` | Optional compatibility step with another repository |
| `verify` | type-check, lint, test, build | Commands that must pass |
| `releases.dir`, `releases.outDir` | `docs/releases`, `.release-toolkit` | Release-note content and PDF output |

Call the dev branch `DEV` and the main branch `MAIN` below.

## prepare

1. **Start state.** `git status --short` is empty, the current branch is `DEV`, and after `git fetch -q origin --tags` it equals `origin/DEV`. Otherwise stop and ask.

2. **Scope.** `git log --oneline --no-merges origin/MAIN..origin/DEV`. Group commits by what users see (new, improvement, fix; internal cleanups on one line).
   Done when every commit is in a group or deliberately left out.

3. **Version number.** If not given, propose one: MINOR for new features, PATCH for fixes only (`git describe --tags --abbrev=0 origin/MAIN` shows the last release). Do not continue before the user confirms.

4. **Compatibility** (only when `compat.enabled` is true). Read `compat.doc` for the sections listing work that depends on the other repository. Run `gh release list -R <compat.repo> --limit 5` and check that the needed version is published. If it is not, stop and say the release cannot go out.
   Done when each dependency says "published in version X" or "user confirmed".

5. **Verify.** Run every command in `verify`. If one fails, stop.

6. **Release notes PDF.** Write the content to `<releases.dir>/X.Y.Z.json` (schema and example: `docs/content-schema.md` and `examples/en/releases/1.2.0.json` of release-toolkit) in the users' language: screen names and benefits, no jargon, no commit language, no known gaps up front. Run `npx @kursatdemirdelen/release-toolkit pdf X.Y.Z`, inspect the PDF page by page (overflow, cut-off content) and send it to the user. Do not continue before the user approves.
   Done when the PDF exists, was sent and approved; the JSON goes into the prepare commit.

7. **Prepare commit.** `npm version X.Y.Z --no-git-tag-version` (package.json and lock file), plus the content JSON, plus the update of `compat.doc` if the compat step is on. Show the diff, get approval, commit with the message `Prepare release X.Y.Z` (apply `git.commitRules`) and `git push origin DEV`.

8. **Pull request.** Write the release notes (title, optional "Requires <other repo> >= X.Y" line, New / Improvements / Fixes bullets). Show them to the user; after approval run `gh pr create --base MAIN --head DEV --title "Release <tag>" --body-file <notes>`.
   Done when you have the PR link. Tell the user to merge it using `git.mergeStrategy`, then run `/release X.Y.Z publish`.

## publish

1. `gh pr list --base MAIN --head DEV --state merged --limit 1` and `git fetch -q origin --tags`. If the release PR is not merged, stop.
2. Tag the tip of `origin/MAIN` with an annotated tag named by `git.tagFormat`: `git tag -a <tag> origin/MAIN -m "Release X.Y.Z"`. Stop if the tag exists. Ask for approval, then `git push origin <tag>`.
3. Write the release text with `npx @kursatdemirdelen/release-toolkit notes X.Y.Z --out <file>` (from the same JSON as the PDF), then `gh release create <tag> --verify-tag --title <tag> --notes-file <file>`.
4. Run the `/sync-branches` steps so MAIN and DEV are aligned.
5. **Report.** Tag, Release link, required version of the other repository (if any). Deployment is not part of this command; remind the user.
