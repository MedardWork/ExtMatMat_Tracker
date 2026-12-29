# Releasing the desktop app

Only when the person asks for a new version, never on your own after a change: they check for bugs first and then say so.

1. Add the section `## <version> (<date>)` to the top of `CHANGELOG.md`: Slovak, for users, short and qualitative, one line per
   change, no technical details. It becomes the release page (`dev/release-notes.js`); the workflow fails without it.
2. Bump `version` in `package.json` and both `version` fields at the top of `package-lock.json`, merge to `main`.
3. Start the workflow *Desktop app* on `main`; it tags `v<version>` itself. From a cloud session, where a tag push hangs up,
   use the GitHub tool `actions_run_trigger` (`run_workflow`, `desktop.yml`, ref `main`) or
   `gh api -X POST repos/MedardWork/ExtMatMat_Tracker/actions/workflows/desktop.yml/dispatches -f ref=main`.
4. It builds the macOS installer (Apple Silicon only; Windows and Linux were dropped on 2026-12-17) and publishes it with the page
   pack for installed apps. If the macOS job is cancelled for lack of a runner, re-run the failed jobs.

A push that touches `desktop/`, `server/`, `build/`, `package*.json` or the workflow also builds, without releasing.

## Things that bite

- **Updates without reinstalling (2026-11-20, from 1.5.3):** the release job runs `dev/webbundle.js`, which attaches
  `web.json` + `Maturita-<v>-web.json.gz` (the page files, never `js/data/plan.js`). `desktop/update.js` reads
  `releases/latest/download/web.json` of `updateRepo` (package.json, the public repo) and applies it only if the pack's
  `shell` equals its own `shellId()` (server/webfiles.js: a hash of `server/*.js` + `desktop/*.js`). So any change to
  server/ or desktop/ means users must install the new installer (the app offers the page once); keep such changes
  rare and release them on their own. Test: `MATURITA_UPDATE_URL=<local server>` makes an unpackaged app check too
  (`xvfb-run -a node dev/update-check.js` drives the real app through update, restart, reset, other shell, bad checksum); `MATURITA_NO_UPDATE=1` turns it off.
- **macOS build:** without an Apple certificate electron-builder signs nothing, and macOS then refuses the app
  ("is damaged"). `package.json` therefore has `mac.identity: "-"` (ad-hoc) with `hardenedRuntime: false`; keep both. The Mac build is `arm64` only (the person, 2026-11-18: only Macs with an M chip; universal was ~550 MB), output in `dist/mac-arm64/`.
  The workflow checks the signature and starts every packaged build with `MATURITA_SMOKE=1` (desktop/main.js: page
  rendered + database answers + the graph tool drew a curve, exit code 0/1). Locally: `npx electron-builder --linux dir`, then
  `MATURITA_SMOKE=1 xvfb-run -a dist/linux-unpacked/maturita-tracker --no-sandbox`. `dev/check.js` uses `file://`,
  so it does not cover the app shell.
- `node dev/desktop-check.js` (after `npm ci`; `xvfb-run -a` in front in a cloud session, `quick` for a few pages) drives the
  real Electron app: every tool with every preset, saving, reload, export, clipboard, import, outside links, closing.
  If the Electron binary is missing after `npm ci`, run `node node_modules/electron/install.js`.
