---
name: ship-dev
description: Verify the changes, make one commit and push it to the dev branch.
disable-model-invocation: true
argument-hint: "[note for the commit, e.g. 'separate commit: logo warning']"
---

Typing this command is the user's permission to commit and push. Extra note: $ARGUMENTS

Read `release-toolkit.config.json`: `git.devBranch` (default `dev`, called `DEV` here), `verify` (commands to run) and `git.commitRules` (extra rules for commit messages; follow them literally, they may cover language, prefixes or attribution lines).

1. **Branch.** `git branch --show-current` must be `DEV`. If you are on another branch, stop and ask: larger work goes through a pull request.
   Done when the branch is `DEV`.

2. **Scope.** List the files that will be committed with `git status --short` and `git diff --stat`. Secret files (`.env*`, credentials, tokens) and files unrelated to the work stay out; ask about anything doubtful.
   Done when every file in the commit was chosen on purpose.

3. **Verify.** Run the commands in `verify` except a production build unless the user asked for it (default: type-check, lint, test). If one is red, stop: show the error, do not commit, suggest a fix.
   Done when all are green and you have the last lines of their output.

4. **Commit.** One commit for one piece of work; if the note says "separate commit", split by piece of work. Message: a short imperative title, optional `- ` bullets below, plus whatever `git.commitRules` demands. Author is only the configured git user.
   Done when `git log --oneline -1` shows the new commit and `git status --short` is empty (except deliberately excluded files).

5. **Push.** `git fetch -q origin`, then `git rev-list --left-right --count origin/DEV...DEV`. If the left number is greater than 0 (new commits upstream), stop and ask. Otherwise `git push origin DEV`.
   Done when the output has a `xxxxxxx..yyyyyyy  DEV -> DEV` line.

6. **Report.** Commit hash and title, push range, results of the verify commands (test counts included) and excluded files. A push may trigger CI; if you do not know its result, say so.
