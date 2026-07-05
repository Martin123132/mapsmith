import { isBoard, type Board } from './boardFile.js'

export const AUTOSAVE_KEY = 'mapsmith-board-draft-v1'
export const AUTOSAVE_VERSION = 1

export type BoardDraftRecord = {
  type: 'mapsmith-board-draft'
  version: typeof AUTOSAVE_VERSION
  savedAt: number
  board: Board
}

export const isBoardDraftRecord = (value: unknown): value is BoardDraftRecord => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false
  }

  const candidate = value as {
    type?: unknown
    version?: unknown
    savedAt?: unknown
    board?: unknown
  }

  return (
    candidate.type === 'mapsmith-board-draft' &&
    candidate.version === AUTOSAVE_VERSION &&
    typeof candidate.savedAt === 'number' &&
    Number.isFinite(candidate.savedAt) &&
    isBoard(candidate.board)
  )
}

export const createBoardDraftRecord = (board: Board): BoardDraftRecord => ({
  type: 'mapsmith-board-draft',
  version: AUTOSAVE_VERSION,
  savedAt: Date.now(),
  board,
})

export const parseBoardDraft = (raw: string): BoardDraftRecord | null => {
  try {
    const parsed: unknown = JSON.parse(raw)
    return isBoardDraftRecord(parsed) ? parsed : null
  } catch {
    return null
  }
}
