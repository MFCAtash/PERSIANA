#!/usr/bin/env sh
# Publishes the local repo to GitHub (needs your account). Usage: sh scripts/publish-repo.sh <github-user> [repo-name]
# Private first: photo licences are unverified (NOTICE.md).
set -e
USER_NAME="${1:?github user}"; REPO="${2:-persiana}"
if command -v gh >/dev/null 2>&1; then gh repo create "$USER_NAME/$REPO" --private --source=. --remote=origin --push
else git remote add origin "https://github.com/$USER_NAME/$REPO.git" && git push -u origin main; fi
