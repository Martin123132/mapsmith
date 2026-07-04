export const BOARD_VERSION = 1
export const BOARD_FILE_TYPE = 'canvasforge-board'

export type ShapeKind = 'rectangle' | 'diamond' | 'ellipse' | 'text'
export type PortName = 'north' | 'east' | 'south' | 'west'

export type DiagramNode = {
  id: string
  kind: ShapeKind
  x: number
  y: number
  width: number
  height: number
  fill: string
  stroke: string
  text: string
  fontSize: number
}

export type Connector = {
  id: string
  from: string
  to: string
  fromPort?: PortName
  toPort?: PortName
  label?: string
  labelOffsetX?: number
  labelOffsetY?: number
  showLabel?: boolean
  stroke: string
}

export type Board = {
  name: string
  nodes: DiagramNode[]
  connectors: Connector[]
}

export type BoardFile = {
  type: typeof BOARD_FILE_TYPE
  version: typeof BOARD_VERSION
  board: Board
}

export type BoardImportSanitization = {
  board: Board
  warnings: string[]
}

const shapeKinds: ShapeKind[] = ['rectangle', 'diamond', 'ellipse', 'text']
const portNames: PortName[] = ['north', 'east', 'south', 'west']

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

const isString = (value: unknown): value is string => typeof value === 'string'

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0

const isShapeKind = (value: unknown): value is ShapeKind =>
  isString(value) && shapeKinds.includes(value as ShapeKind)

const isPortName = (value: unknown): value is PortName =>
  isString(value) && portNames.includes(value as PortName)

const dedupeById = <T extends { id: string }>(items: T[]) => {
  const seen = new Set<string>()
  const kept: T[] = []
  const dropped: string[] = []

  for (const item of items) {
    if (seen.has(item.id)) {
      dropped.push(item.id)
      continue
    }

    seen.add(item.id)
    kept.push(item)
  }

  return { kept, dropped }
}

export const sanitizeBoardForImport = (board: Board): BoardImportSanitization => {
  const warnings: string[] = []
  const uniqueNodes = dedupeById(board.nodes)
  const uniqueConnectors = dedupeById(board.connectors)
  const nodeIds = new Set(uniqueNodes.kept.map((node) => node.id))

  const validConnectors = uniqueConnectors.kept.filter((connector) => {
    const fromExists = nodeIds.has(connector.from)
    const toExists = nodeIds.has(connector.to)

    if (!fromExists || !toExists) {
      warnings.push(`Removed dangling connector ${connector.id} (${connector.from} -> ${connector.to})`)
      return false
    }

    return true
  })

  const duplicateNodeIds = [...new Set(uniqueNodes.dropped)]
  const duplicateConnectorIds = [...new Set(uniqueConnectors.dropped)]

  if (duplicateNodeIds.length > 0) {
    warnings.push(`Removed duplicate node id(s): ${duplicateNodeIds.join(', ')}`)
  }

  if (duplicateConnectorIds.length > 0) {
    warnings.push(`Removed duplicate connector id(s): ${duplicateConnectorIds.join(', ')}`)
  }

  return {
    board: {
      ...board,
      nodes: uniqueNodes.kept,
      connectors: validConnectors,
    },
    warnings,
  }
}

const isNode = (value: unknown): value is DiagramNode => {
  if (!isRecord(value)) {
    return false
  }

  return (
    isNonEmptyString(value.id) &&
    isShapeKind(value.kind) &&
    isFiniteNumber(value.x) &&
    isFiniteNumber(value.y) &&
    isFiniteNumber(value.width) &&
    isFiniteNumber(value.height) &&
    value.width > 0 &&
    value.height > 0 &&
    isString(value.fill) &&
    isString(value.stroke) &&
    isString(value.text) &&
    isFiniteNumber(value.fontSize) &&
    value.fontSize > 0
  )
}

const isConnector = (value: unknown): value is Connector => {
  if (!isRecord(value)) {
    return false
  }

  const fromPortValid = value.fromPort === undefined || isPortName(value.fromPort)
  const toPortValid = value.toPort === undefined || isPortName(value.toPort)
  const labelValid = value.label === undefined || isString(value.label)
  const labelOffsetXValid =
    value.labelOffsetX === undefined || (isFiniteNumber(value.labelOffsetX) && Number.isFinite(value.labelOffsetX))
  const labelOffsetYValid =
    value.labelOffsetY === undefined || (isFiniteNumber(value.labelOffsetY) && Number.isFinite(value.labelOffsetY))
  const showLabelValid = value.showLabel === undefined || typeof value.showLabel === 'boolean'

  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.from) &&
    isNonEmptyString(value.to) &&
    isString(value.stroke) &&
    fromPortValid &&
    toPortValid &&
    labelValid &&
    labelOffsetXValid &&
    labelOffsetYValid &&
    showLabelValid
  )
}

export const isBoard = (value: unknown): value is Board => {
  if (!isRecord(value)) {
    return false
  }

  return (
    isString(value.name) &&
    Array.isArray(value.nodes) &&
    value.nodes.every(isNode) &&
    Array.isArray(value.connectors) &&
    value.connectors.every(isConnector)
  )
}

export const isBoardFile = (value: unknown): value is BoardFile => {
  if (!isRecord(value)) {
    return false
  }

  return value.type === BOARD_FILE_TYPE && value.version === BOARD_VERSION && isBoard(value.board)
}

const parseBoardFilePayload = (value: unknown): Board => {
  if (isBoard(value)) {
    return value
  }

  if (!isRecord(value)) {
    throw new Error('Board payload is not an object')
  }

  if (value.type !== BOARD_FILE_TYPE) {
    throw new Error(`Unsupported board file type "${String(value.type ?? 'none')}"`)
  }

  if (value.version !== BOARD_VERSION) {
    throw new Error(`Unsupported board file version "${String(value.version ?? 'none')}"`)
  }

  if (!isBoard(value.board)) {
    throw new Error('Board payload is not a valid Mapsmith board')
  }

  return value.board
}

export const serializeBoardFile = (board: Board): string =>
  JSON.stringify(
    {
      type: BOARD_FILE_TYPE,
      version: BOARD_VERSION,
      board,
    } satisfies BoardFile,
    null,
    2,
  )

export const parseBoardFileText = (text: string): Board => {
  let parsed: unknown

  try {
    parsed = JSON.parse(text)
  } catch (error) {
    const message = error instanceof Error ? ` (${error.message})` : ''
    throw new Error(
      `Board file is not valid JSON${message}`,
      { cause: error },
    )
  }

  try {
    return parseBoardFilePayload(parsed)
  } catch (error) {
    if (error instanceof Error) {
      throw error
    }

    throw new Error('Invalid Mapsmith board', { cause: error })
  }
}
