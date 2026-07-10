#!/usr/bin/env bash
# Wraps `playwright test` so extra CLI args (--grep, --project, file paths, etc.)
# forward correctly, while still always generating the Allure report afterward.
#
# Convenience: any bare "@tag" argument (e.g. `npm run test @smoke`) is treated
# as a tag filter and converted to `--grep`, instead of being passed through as
# a literal file-path pattern (which is what Playwright's CLI does with a bare
# positional arg, and reports "No tests found" for since no file is named @smoke).
set -uo pipefail

rm -rf allure-results

playwright_args=()
tags=()
for arg in "$@"; do
  if [[ "$arg" =~ ^@[A-Za-z0-9_-]+$ ]]; then
    tags+=("$arg")
  else
    playwright_args+=("$arg")
  fi
done

if [ ${#tags[@]} -gt 0 ]; then
  pattern="$(IFS='|'; echo "${tags[*]}")"
  playwright_args+=(--grep "$pattern")
fi

playwright test "${playwright_args[@]}"
code=$?

npm run allure:generate

exit "$code"
