export type ExportFileStem = string
export type ExportTimeStem = string
export type ExportNames = {
  mapsmith: string
  png: string
  svg: string
}

export const sanitizeExportStem = (name: string): ExportFileStem =>
  name
    .trim()
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-z0-9-]+/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase() || 'mapsmith-board'

export const buildExportTimeStem = (now = new Date()): ExportTimeStem =>
  now
    .toISOString()
    .replace(/T/g, '-')
    .replace(/\..+?$/, '')
    .replace(/:/g, '-')

export const buildExportNames = (name: string, stamp: string): ExportNames => {
  const stem = sanitizeExportStem(name)

  return {
    mapsmith: `${stem}-${stamp}.mapsmith`,
    png: `${stem}-${stamp}.png`,
    svg: `${stem}-${stamp}.svg`,
  }
}

