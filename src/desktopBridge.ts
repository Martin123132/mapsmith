export type DesktopFileKind = 'board' | 'png' | 'svg'

export type DesktopOpenResult = {
  fileName: string
  text: string
}

export type DesktopSaveResult = {
  status: 'cancelled' | 'saved'
  fileName?: string
}

type DesktopBridge = {
  platform: string
  openBoard: () => Promise<DesktopOpenResult | null>
  saveFile: (request: {
    kind: DesktopFileKind
    suggestedName: string
    data: string | Uint8Array
  }) => Promise<DesktopSaveResult>
}

declare global {
  interface Window {
    mapsmithDesktop?: DesktopBridge
  }
}

export const openBoardInDesktop = async (): Promise<DesktopOpenResult | null | undefined> => {
  const bridge = window.mapsmithDesktop
  return bridge ? bridge.openBoard() : undefined
}

export const saveBlobInDesktop = async (
  blob: Blob,
  suggestedName: string,
  kind: DesktopFileKind,
): Promise<DesktopSaveResult | null> => {
  const bridge = window.mapsmithDesktop
  if (!bridge) {
    return null
  }

  const data = kind === 'png'
    ? new Uint8Array(await blob.arrayBuffer())
    : await blob.text()

  return bridge.saveFile({ kind, suggestedName, data })
}
