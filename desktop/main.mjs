import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { basename, extname, isAbsolute, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  net,
  protocol,
  session,
} from 'electron'

const APP_ID = 'uk.co.twohandsnetwork.mapsmith'
const BOARD_BYTE_LIMIT = 16 * 1024 * 1024
const EXPORT_BYTE_LIMIT = 100 * 1024 * 1024
const DEV_HOSTS = new Set(['127.0.0.1', 'localhost'])
const FILE_KINDS = {
  board: {
    extension: '.mapsmith',
    filters: [{ name: 'Mapsmith board', extensions: ['mapsmith'] }],
    maxBytes: BOARD_BYTE_LIMIT,
  },
  png: {
    extension: '.png',
    filters: [{ name: 'PNG image', extensions: ['png'] }],
    maxBytes: EXPORT_BYTE_LIMIT,
  },
  svg: {
    extension: '.svg',
    filters: [{ name: 'SVG image', extensions: ['svg'] }],
    maxBytes: EXPORT_BYTE_LIMIT,
  },
}

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'mapsmith',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
    },
  },
])
app.enableSandbox()

const configuredDataDirectory = process.env.MAPSMITH_DATA_DIR?.trim()
if (configuredDataDirectory) {
  if (!isAbsolute(configuredDataDirectory)) {
    throw new Error('MAPSMITH_DATA_DIR must be an absolute path')
  }

  await mkdir(configuredDataDirectory, { recursive: true })
  app.setPath('userData', configuredDataDirectory)
  app.setPath('sessionData', join(configuredDataDirectory, 'session'))
  app.setAppLogsPath(join(configuredDataDirectory, 'logs'))
}

const getDevServerOrigin = () => {
  const raw = process.env.MAPSMITH_DEV_SERVER_URL?.trim()
  if (!raw) {
    return null
  }

  const url = new URL(raw)
  if (url.protocol !== 'http:' || !DEV_HOSTS.has(url.hostname)) {
    throw new Error('MAPSMITH_DEV_SERVER_URL must use localhost over HTTP')
  }

  return url.origin
}

const devServerOrigin = getDevServerOrigin()

const isTrustedUrl = (rawUrl) => {
  try {
    const url = new URL(rawUrl)
    if (devServerOrigin) {
      return url.origin === devServerOrigin
    }

    return url.protocol === 'mapsmith:' && url.host === 'app'
  } catch {
    return false
  }
}

const assertTrustedSender = (event) => {
  const senderFrame = event.senderFrame
  const senderUrl = senderFrame?.url ?? event.sender.getURL()
  if (!senderFrame || senderFrame !== event.sender.mainFrame || !isTrustedUrl(senderUrl)) {
    throw new Error('Rejected desktop request from an untrusted renderer')
  }
}

const normalizeSuggestedName = (suggestedName, extension) => {
  if (typeof suggestedName !== 'string' || suggestedName.trim().length === 0) {
    throw new Error('A suggested file name is required')
  }

  const safeBase = basename(suggestedName.trim())
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
    .slice(0, 180)
  const withExtension = extname(safeBase).toLowerCase() === extension
    ? safeBase
    : `${safeBase}${extension}`

  return withExtension || `mapsmith-export${extension}`
}

const toBuffer = (data, maxBytes) => {
  let buffer
  if (typeof data === 'string') {
    buffer = Buffer.from(data, 'utf8')
  } else if (ArrayBuffer.isView(data)) {
    buffer = Buffer.from(data.buffer, data.byteOffset, data.byteLength)
  } else {
    throw new Error('Desktop file data must be text or bytes')
  }

  if (buffer.byteLength === 0 || buffer.byteLength > maxBytes) {
    throw new Error(`Desktop file data must be between 1 byte and ${maxBytes} bytes`)
  }

  return buffer
}

const registerDesktopFileHandlers = () => {
  ipcMain.handle('desktop:open-board', async (event) => {
    assertTrustedSender(event)
    const parentWindow = BrowserWindow.fromWebContents(event.sender) ?? undefined
    const result = await dialog.showOpenDialog(parentWindow, {
      title: 'Open Mapsmith board',
      properties: ['openFile'],
      filters: [
        { name: 'Mapsmith boards', extensions: ['mapsmith', 'canvasforge', 'json'] },
      ],
    })

    if (result.canceled || result.filePaths.length !== 1) {
      return null
    }

    const filePath = result.filePaths[0]
    const fileStats = await stat(filePath)
    if (!fileStats.isFile() || fileStats.size > BOARD_BYTE_LIMIT) {
      throw new Error('Board files must be regular files no larger than 16 MB')
    }

    return {
      fileName: basename(filePath),
      text: await readFile(filePath, 'utf8'),
    }
  })

  ipcMain.handle('desktop:save-file', async (event, request) => {
    assertTrustedSender(event)
    if (
      !request ||
      typeof request !== 'object' ||
      typeof request.kind !== 'string' ||
      !Object.hasOwn(FILE_KINDS, request.kind)
    ) {
      throw new Error('Unsupported desktop file type')
    }

    const fileKind = FILE_KINDS[request.kind]
    const suggestedName = normalizeSuggestedName(request.suggestedName, fileKind.extension)
    const data = toBuffer(request.data, fileKind.maxBytes)
    const parentWindow = BrowserWindow.fromWebContents(event.sender) ?? undefined
    const result = await dialog.showSaveDialog(parentWindow, {
      title: `Save ${suggestedName}`,
      defaultPath: suggestedName,
      filters: fileKind.filters,
    })

    if (result.canceled || !result.filePath) {
      return { status: 'cancelled' }
    }

    const destination = extname(result.filePath).toLowerCase() === fileKind.extension
      ? result.filePath
      : `${result.filePath}${fileKind.extension}`
    await writeFile(destination, data, { flag: 'w' })

    return { status: 'saved', fileName: basename(destination) }
  })
}

const registerAppProtocol = () => {
  const distRoot = resolve(app.getAppPath(), 'dist')

  protocol.handle('mapsmith', async (request) => {
    try {
      const requestUrl = new URL(request.url)
      const relativePath = decodeURIComponent(requestUrl.pathname).replace(/^\/+/, '') || 'index.html'
      const assetPath = resolve(distRoot, relativePath)
      const pathFromRoot = relative(distRoot, assetPath)
      if (pathFromRoot.startsWith('..') || isAbsolute(pathFromRoot)) {
        return new Response('Not found', { status: 404 })
      }

      return net.fetch(pathToFileURL(assetPath).toString())
    } catch {
      return new Response('Not found', { status: 404 })
    }
  })
}

let mainWindow = null

const createMainWindow = async () => {
  const window = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    backgroundColor: '#f4f7fb',
    autoHideMenuBar: true,
    title: 'Mapsmith',
    webPreferences: {
      preload: join(app.getAppPath(), 'desktop', 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      navigateOnDragDrop: false,
    },
  })

  mainWindow = window
  window.on('closed', () => {
    if (mainWindow === window) {
      mainWindow = null
    }
  })
  window.once('ready-to-show', () => window.show())
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-attach-webview', (event) => event.preventDefault())
  window.webContents.on('will-navigate', (event, targetUrl) => {
    if (!isTrustedUrl(targetUrl)) {
      event.preventDefault()
    }
  })

  if (devServerOrigin) {
    await window.loadURL(`${devServerOrigin}/`)
    window.webContents.openDevTools({ mode: 'detach' })
  } else {
    await window.loadURL('mapsmith://app/')
  }

  if (process.env.MAPSMITH_SMOKE_TEST === '1') {
    const result = await window.webContents.executeJavaScript(`({
      title: document.title,
      appHeading: document.querySelector('.brand h1')?.textContent ?? '',
      desktopBridge: typeof window.mapsmithDesktop?.openBoard === 'function' &&
        typeof window.mapsmithDesktop?.saveFile === 'function',
      protocol: window.location.protocol,
    })`)
    const passed = result.title === 'Mapsmith' &&
      result.appHeading === 'Mapsmith' &&
      result.desktopBridge === true &&
      result.protocol === 'mapsmith:'
    console.log(`MAPSMITH_DESKTOP_SMOKE ${JSON.stringify({ ...result, passed })}`)
    app.exit(passed ? 0 : 1)
  }
}

app.whenReady().then(async () => {
  app.setAppUserModelId(APP_ID)
  registerAppProtocol()
  registerDesktopFileHandlers()
  session.defaultSession.setPermissionCheckHandler(() => false)
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false))
  await createMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      void createMainWindow()
    }
  })
}).catch((error) => {
  console.error(error)
  app.exit(1)
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
