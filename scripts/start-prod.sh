#!/bin/zsh
# Production launcher for the Crossing app (managed by launchd).
# next start serves the prebuilt .next on port 3000; NODE_ENV defaults to production.
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
export PORT=3000
cd /Users/kevin/Crossing || exit 1
exec /opt/homebrew/bin/pnpm start
