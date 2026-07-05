export type ExportFileStem = string
export type ExportTimeStem = string
export type ExportSequenceState = Record<string, number>

const MAX_STEM_LENGTH = 64

const cleanupStem = (rawStem: string) => {
  const trimmed = rawStem.replace(/-+$/g, '')
  return trimmed.length > MAX_STEM_LENGTH
    ? trimmed.slice(0, MAX_STEM_LENGTH).replace(/-+$/g, '')
    : trimmed
}

export type ExportNames = {
  mapsmith: string
  png: string
  svg: string
}

export const sanitizeExportStem = (name: string): ExportFileStem =>
  cleanupStem(
    name
    .trim()
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-z0-9-]+/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase() || 'mapsmith-board',
  ) || 'mapsmith-board'

export const buildExportTimeStem = (now = new Date()): ExportTimeStem =>
  now
    .toISOString()
    .replace(/T/g, '-')
    .replace(/\..+?$/, '')
    .replace(/:/g, '-')

export const buildExportSequenceKey = (name: string, stamp: string) => `${sanitizeExportStem(name)}-${stamp}`

export const nextExportSequence = (state: ExportSequenceState, key: string): number => {
  const next = (state[key] ?? 0) + 1
  state[key] = next
  return next
}

export const buildExportNames = (name: string, stamp: string, sequence = 1): ExportNames => {
  const stem = sanitizeExportStem(name)
  const suffix = sequence > 1 ? `-${sequence}` : ''

  return {
    mapsmith: `${stem}-${stamp}${suffix}.mapsmith`,
    png: `${stem}-${stamp}${suffix}.png`,
    svg: `${stem}-${stamp}${suffix}.svg`,
  }
}
