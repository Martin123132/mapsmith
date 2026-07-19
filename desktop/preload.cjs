const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('mapsmithDesktop', Object.freeze({
  platform: process.platform,
  openBoard: () => ipcRenderer.invoke('desktop:open-board'),
  saveFile: (request) => ipcRenderer.invoke('desktop:save-file', request),
}))
