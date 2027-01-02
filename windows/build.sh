#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
PAGES_BASE=/ node_modules/.bin/vite build --outDir windows/site --mode windows
node licenses.mjs windows/site
cp src/host.json windows/site/host.json
node windows/icon.mjs
(cd windows && go run github.com/akavel/rsrc@v0.10.2 -arch amd64 -ico mascotte.ico -o icon_windows_amd64.syso)
# All resources are embedded. Do not retain a stale PWA worker across EXE upgrades.
(cd windows && gofmt -w *.go && go test ./... && GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags="-s -w -H windowsgui" -o Tracube.exe .)
