# Desktop Packaging

Mapsmith's Windows application packages the existing Vite editor with Electron. The browser and desktop builds share the same React code and `.mapsmith` file format.

## Desktop Contract

- Application id: `uk.co.twohandsnetwork.mapsmith`
- Product name: `Mapsmith`
- Initial platform: Windows x64
- Installer: assisted NSIS installer with a user-selectable destination
- Package version: `0.1.0`
- Installer output: `release/Mapsmith-Setup-<version>-x64.exe`
- Publishing: disabled; packaging commands never upload, tag, or create a release

The renderer has Node.js integration disabled, context isolation and Chromium sandboxing enabled, and a restrictive content security policy. It loads only local packaged assets. The preload bridge exposes native board-open and file-save operations; the main process validates the sender, file kind, filename, and payload size before showing a system dialog. Production fuses disable Electron's Node mode and Node CLI environment hooks, require the integrity-checked ASAR, and withhold extra `file://` privileges.

## Commands

```bash
npm run verify:desktop
npm run desktop:dev
npm run desktop:smoke
npm run desktop:pack
npm run desktop:dist
```

`desktop:smoke` builds the web application, opens the packaged-content protocol in Electron, checks the rendered Mapsmith heading and native bridge, then exits without opening a dialog.

`desktop:pack` creates an unpacked Windows application for inspection. `desktop:dist` creates the installer. Both pass `--publish never` to electron-builder.

## D-Drive Workspace

On this Windows development system, `scripts/desktop-runner.mjs` defaults to:

- npm cache: `D:\codex-cache\npm`
- Electron cache: `D:\codex-cache\electron`
- electron-builder cache: `D:\codex-cache\electron-builder`
- temporary files: `D:\codex-temp\mapsmith-desktop\temp`
- desktop QA user data: `D:\codex-temp\mapsmith-desktop\user-data`
- packaging output: the repository-local `release/` directory on `D:`

Set `MAPSMITH_WORK_ROOT` to override the temporary and QA user-data root. Contributors without a `D:` drive fall back to their operating-system temporary directory.

## App-Store Handoff

A future store entry should consume the version, application id, installer path, architecture, SHA-256 digest, license summary, and minimum Windows version from a generated manifest. The store must not infer permission to publish from a successful local build.

Before distributing a first installer:

1. Run `npm run check`, `npm run audit`, `npm run desktop:smoke`, and `npm run desktop:dist`.
2. Verify the installer on a clean Windows test account and choose a non-system drive when required.
3. Add an organization-controlled code-signing certificate and verify its timestamped signature.
4. Confirm the store presents the PolyForm Noncommercial and commercial-licensing posture accurately.
5. Confirm no boards, user-data directories, local paths, caches, credentials, or secrets are bundled.

The current installer is intentionally unsigned and is not ready for public distribution. No updater, telemetry, account system, or remote service is bundled.
