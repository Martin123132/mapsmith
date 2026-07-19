import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const readText = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8')
const packageJson = JSON.parse(await readText('package.json'))
const [mainProcess, preload, runner, viteConfig, indexHtml, icon] = await Promise.all([
  readText('desktop/main.mjs'),
  readText('desktop/preload.cjs'),
  readText('scripts/desktop-runner.mjs'),
  readText('vite.config.ts'),
  readText('index.html'),
  readText('build/icon.svg'),
])

for (const scriptPath of ['desktop/main.mjs', 'desktop/preload.cjs', 'scripts/desktop-runner.mjs']) {
  execFileSync(process.execPath, ['--check', fileURLToPath(new URL(`../${scriptPath}`, import.meta.url))])
}

assert.equal(packageJson.private, true, 'The package must remain private')
assert.equal(packageJson.main, 'desktop/main.mjs', 'Electron must use the checked main process')
assert.equal(packageJson.build.appId, 'uk.co.twohandsnetwork.mapsmith')
assert.equal(packageJson.build.nsis.oneClick, false, 'The installer must show its destination')
assert.equal(packageJson.build.nsis.allowToChangeInstallationDirectory, true)
assert.equal(packageJson.build.npmRebuild, false)
assert.equal(packageJson.dependencies, undefined, 'The packaged main process must have no production modules')
for (const bundledDependency of ['lucide-react', 'react', 'react-dom']) {
  assert.ok(packageJson.devDependencies[bundledDependency], `${bundledDependency} must remain a build-time dependency`)
}
assert.deepEqual(packageJson.build.electronFuses, {
  runAsNode: false,
  enableCookieEncryption: true,
  enableNodeOptionsEnvironmentVariable: false,
  enableNodeCliInspectArguments: false,
  enableEmbeddedAsarIntegrityValidation: true,
  onlyLoadAppFromAsar: true,
  grantFileProtocolExtraPrivileges: false,
})
assert.match(packageJson.scripts['desktop:dist'], /desktop-runner\.mjs dist/)
assert.match(packageJson.scripts.check, /verify:desktop/)

for (const securityMarker of [
  'contextIsolation: true',
  'nodeIntegration: false',
  'sandbox: true',
  'webSecurity: true',
  "setWindowOpenHandler(() => ({ action: 'deny' }))",
  "setPermissionRequestHandler((_webContents, _permission, callback) => callback(false))",
  "ipcMain.handle('desktop:open-board'",
  "ipcMain.handle('desktop:save-file'",
]) {
  assert.ok(mainProcess.includes(securityMarker), `Missing desktop security marker: ${securityMarker}`)
}

assert.doesNotMatch(preload, /ipcRenderer\.(send|sendSync)\b/, 'Preload must not expose generic IPC sends')
assert.match(preload, /openBoard:/)
assert.match(preload, /saveFile:/)
assert.match(runner, /D:\\\\codex-temp\\\\mapsmith-desktop/, 'Windows desktop work must default to D:')
assert.match(runner, /ELECTRON_BUILDER_CACHE/)
assert.match(runner, /MAPSMITH_DATA_DIR/)
assert.match(viteConfig, /base: '\.\/'/)
assert.match(indexHtml, /Content-Security-Policy/)
assert.match(icon, /<title(?:\s[^>]*)?>Mapsmith<\/title>/)

console.log('Desktop shell verification passed')
