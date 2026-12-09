---
name: sync-branches
description: After a PR is merged on GitHub, align local main and dev with origin and clean up merged local branches.
disable-model-invocation: true
argument-hint: "[PR number, optional]"
---

The user merged a PR on GitHub. PR: $ARGUMENTS

Read `release-toolkit.config.json` for `git.devBranch` (default `dev`) and `git.mainBranch` (default `main`); call them `DEV` and `MAIN`.

1. **Clean working tree.** `git status --short` must be empty. If not, stop: list the changes and ask what to do (commit, stash or wait).
   Done when the tree is clean.

2. **PR state** (when a number is given). `gh pr view <no> --json state,baseRefName,mergedAt`. If `state` is not MERGED, stop and say so.

3. **MAIN.** `git fetch origin --prune -q`, `git checkout -q MAIN`, `git pull -q --ff-only origin MAIN`.
   Done when `git rev-parse MAIN origin/MAIN` prints the same hash twice.

4. **DEV.** `git checkout -q DEV`, `git pull -q --ff-only origin DEV`, then `git merge --ff-only origin/MAIN`:
   - If the fast-forward succeeds and DEV changed, `git push origin DEV` (DEV now carries the merge commit from MAIN).
   - If it says "Not possible to fast-forward", DEV has commits MAIN lacks: stop, show `git log --oneline origin/MAIN..DEV` and ask how to combine them.
   Done when `git merge-base --is-ancestor origin/MAIN DEV` succeeds and `DEV` equals `origin/DEV`.

5. **Local branch cleanup.** Collect `git branch --merged MAIN` and branches marked `: gone]` in `git branch -vv` (never MAIN or DEV). Delete each with `git branch -d`. If `-d` refuses (squash-merged branch), leave it, list it and ask.
   Done when the reason for every remaining local branch is known.

6. **Report.** Final state is on DEV. Show the latest commits of both branches, deleted branches and open questions. Deleting remote branches and tagging are not part of this command; suggest them if needed.
