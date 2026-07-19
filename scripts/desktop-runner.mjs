import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))
const hasDDrive = process.platform === 'win32' && existsSync('D:\\')
const workRoot = resolve(
  process.env.MAPSMITH_WORK_ROOT ||
    (hasDDrive ? 'D:\\codex-temp\\mapsmith-desktop' : join(tmpdir(), 'mapsmith-desktop')),
)
const cacheRoot = hasDDrive ? 'D:\\codex-cache' : join(workRoot, 'cache')
const childEnvironment = {
  ...process.env,
  ELECTRON_CACHE: join(cacheRoot, 'electron'),
  ELECTRON_BUILDER_CACHE: join(cacheRoot, 'electron-builder'),
  MAPSMITH_DATA_DIR: join(workRoot, 'user-data'),
  TEMP: join(workRoot, 'temp'),
  TMP: join(workRoot, 'temp'),
  npm_config_cache: join(cacheRoot, 'npm'),
}

await Promise.all([
  childEnvironment.ELECTRON_CACHE,
  childEnvironment.ELECTRON_BUILDER_CACHE,
  childEnvironment.MAPSMITH_DATA_DIR,
  childEnvironment.TEMP,
  childEnvironment.npm_config_cache,
].map((directory) => mkdir(directory, { recursive: true })))

const localScript = (...parts) => join(projectRoot, 'node_modules', ...parts)

const runNode = (script, args = [], extraEnvironment = {}) => new Promise((resolveRun, rejectRun) => {
  const child = spawn(process.execPath, [script, ...args], {
    cwd: projectRoot,
    env: { ...childEnvironment, ...extraEnvironment },
    stdio: 'inherit',
    windowsHide: true,
  })
  child.once('error', rejectRun)
  child.once('exit', (code, signal) => {
    if (signal) {
      rejectRun(new Error(`Desktop command ended with signal ${signal}`))
    } else {
      resolveRun(code ?? 1)
    }
  })
})

const waitForServer = async (url, child) => {
  const deadline = Date.now() + 30000
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Vite stopped before ${url} was ready`)
    }

    try {
      const response = await fetch(url)
      if (response.ok) {
        return
      }
    } catch {
      // The development server is still starting.
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 250))
  }

  throw new Error(`Timed out waiting for ${url}`)
}

const findAvailablePort = () => new Promise((resolvePort, rejectPort) => {
  const server = createServer()
  server.unref()
  server.once('error', rejectPort)
  server.listen(0, '127.0.0.1', () => {
    const address = server.address()
    if (!address || typeof address === 'string') {
      server.close()
      rejectPort(new Error('Could not allocate a desktop development port'))
      return
    }

    server.close((error) => {
      if (error) {
        rejectPort(error)
      } else {
        resolvePort(address.port)
      }
    })
  })
})

const runDevelopment = async () => {
  const port = await findAvailablePort()
  const devUrl = `http://127.0.0.1:${port}`
  const vite = spawn(process.execPath, [localScript('vite', 'bin', 'vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    cwd: projectRoot,
    env: childEnvironment,
    stdio: 'inherit',
    windowsHide: true,
  })

  try {
    await waitForServer(devUrl, vite)
    return await runNode(
      localScript('electron', 'cli.js'),
      ['.'],
      { MAPSMITH_DEV_SERVER_URL: devUrl },
    )
  } finally {
    if (vite.exitCode === null) {
      vite.kill()
    }
  }
}

const command = process.argv[2]
let exitCode

if (command === 'dev') {
  exitCode = await runDevelopment()
} else if (command === 'start' || command === 'smoke') {
  exitCode = await runNode(
    localScript('electron', 'cli.js'),
    ['.'],
    command === 'smoke' ? { MAPSMITH_SMOKE_TEST: '1' } : {},
  )
} else if (command === 'pack' || command === 'dist') {
  const builderArguments = command === 'pack'
    ? ['--win', '--x64', '--dir', '--publish', 'never']
    : ['--win', 'nsis', '--x64', '--publish', 'never']
  exitCode = await runNode(localScript('electron-builder', 'out', 'cli', 'cli.js'), builderArguments)
} else {
  throw new Error('Usage: node scripts/desktop-runner.mjs <dev|start|smoke|pack|dist>')
}

process.exitCode = exitCode
