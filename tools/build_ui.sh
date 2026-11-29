#!/bin/sh
# Build the Vite + TypeScript web apps into ui/<app>/dist.
set -eu
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
command -v npm >/dev/null 2>&1 || {
    echo "npm is required to build the web apps" >&2
    exit 1
}
for app in setup remote tv; do
    cd "$here/../ui/$app"
    npm ci
    npm run typecheck
    npm run build
done
echo "built: ui/setup/dist, ui/remote/dist and ui/tv/dist"
