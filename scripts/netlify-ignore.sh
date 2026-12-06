#!/bin/sh
# Netlify runs this before every build (netlify.toml, [build] ignore).
# Exit 0 skips the build; exit 1 builds.
#
# A production deploy costs 15 credits, so commits that can't change the site
# (CI workflows, tests, the browser checks, the status worker, SECURITY.md)
# don't trigger one. When in doubt it builds: the first build, a manual
# "Trigger deploy" of the same commit, or a commit it can't compare against.

[ -n "$CACHED_COMMIT_REF" ] || exit 1
[ "$CACHED_COMMIT_REF" != "$COMMIT_REF" ] || exit 1
git cat-file -e "$CACHED_COMMIT_REF^{commit}" 2>/dev/null || exit 1

if git diff --quiet "$CACHED_COMMIT_REF" "$COMMIT_REF" -- . \
  ':(exclude).github' \
  ':(exclude)tests' \
  ':(exclude)scripts/browser' \
  ':(exclude)scripts/e2e.ts' \
  ':(exclude)ops' \
  ':(exclude)SECURITY.md'; then
  echo "Nothing the site is built from changed since the last build: skipping it."
  exit 0
fi
exit 1
