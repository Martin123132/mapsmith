import { readFile } from 'node:fs/promises'
import {
  parseBoardFileText,
  sanitizeBoardForImport,
  serializeBoardFile,
} from '../src/boardFile.js'

const samplePath = 'examples/portable-flow.mapsmith'

const sampleText = await readFile(samplePath, 'utf8')
const boardFromWrapped = parseBoardFileText(sampleText)

if (!boardFromWrapped.name || boardFromWrapped.nodes.length !== 5 || boardFromWrapped.connectors.length !== 3) {
  throw new Error('Sample board must contain the expected demo structure')
}

const wrappedAgain = serializeBoardFile(boardFromWrapped)
const boardFromWrappedAgain = parseBoardFileText(wrappedAgain)

if (JSON.stringify(boardFromWrapped) !== JSON.stringify(boardFromWrappedAgain)) {
  throw new Error('Wrapped board sample did not round-trip deterministically')
}

const rawPayload = JSON.stringify({
  name: boardFromWrapped.name,
  nodes: boardFromWrapped.nodes,
  connectors: boardFromWrapped.connectors,
})
const boardFromRaw = parseBoardFileText(rawPayload)
if (JSON.stringify(boardFromWrapped) !== JSON.stringify(boardFromRaw)) {
  throw new Error('Raw board payload did not parse to the expected structure')
}

const sanitizedBoard = sanitizeBoardForImport({
  ...boardFromWrapped,
  nodes: [boardFromWrapped.nodes[0], boardFromWrapped.nodes[0], ...boardFromWrapped.nodes.slice(1)],
  connectors: [
    {
      id: 'bad-end',
      from: 'does-not-exist',
      to: boardFromWrapped.nodes[1]?.id ?? boardFromWrapped.nodes[0]?.id,
      stroke: '#0f8b62',
    },
    ...boardFromWrapped.connectors,
    ...boardFromWrapped.connectors,
  ],
})

if (sanitizedBoard.board.nodes.length !== boardFromWrapped.nodes.length) {
  throw new Error('Import sanitization should remove duplicate nodes with the same id')
}

if (sanitizedBoard.board.connectors.some((connector) => connector.id === 'bad-end')) {
  throw new Error('Import sanitization should remove dangling connectors')
}

if (!sanitizedBoard.warnings.some((warning) => warning.includes('duplicate node id'))) {
  throw new Error('Import sanitization should report duplicate node ids')
}

if (!sanitizedBoard.warnings.some((warning) => warning.includes('dangling connector bad-end'))) {
  throw new Error('Import sanitization should report dangling connectors')
}

const duplicateConnectorCase = sanitizeBoardForImport({
  ...boardFromWrapped,
  connectors: [...boardFromWrapped.connectors, { ...boardFromWrapped.connectors[0] }],
})

if (duplicateConnectorCase.board.connectors.length !== boardFromWrapped.connectors.length) {
  throw new Error('Import sanitization should drop duplicate connectors')
}

const firstConnectorId = boardFromWrapped.connectors[0]?.id
if (!firstConnectorId || !firstConnectorCaseHasWarningForDuplicateId(duplicateConnectorCase.warnings, firstConnectorId)) {
  throw new Error('Import sanitization should report duplicate connector ids')
}

const invalidSamples: Array<{ input: string; expects: string }> = [
  { input: 'nonsense', expects: 'Board file is not valid JSON' },
  { input: '[]', expects: 'Board payload is not an object' },
  { input: '{}', expects: 'Unsupported board file type' },
  { input: 'null', expects: 'Board payload is not an object' },
  { input: JSON.stringify({ type: 'canvasforge-board', version: 999, board: boardFromWrapped }), expects: 'Unsupported board file version' },
  {
    input: JSON.stringify({
      type: 'canvasforge-board',
      version: 1,
      board: { ...boardFromWrapped, connectors: [{ ...boardFromWrapped.connectors[0], fromPort: 'invalid' }] },
    }),
    expects: 'Board payload is not a valid Mapsmith board',
  },
  {
    input: JSON.stringify({
      type: 'canvasforge-board',
      version: 1,
      board: { ...boardFromWrapped, connectors: {} as unknown },
    } as unknown),
    expects: 'Board payload is not a valid Mapsmith board',
  },
  {
    input: JSON.stringify({
      type: 'canvasforge-board',
      version: 1,
      board: {
        ...boardFromWrapped,
        nodes: [{ ...boardFromWrapped.nodes[0], id: '   ' }, ...boardFromWrapped.nodes.slice(1)],
      },
    }),
    expects: 'Board payload is not a valid Mapsmith board',
  },
  {
    input: JSON.stringify({
      type: 'canvasforge-board',
      version: 1,
      board: {
        ...boardFromWrapped,
        connectors: [{ ...boardFromWrapped.connectors[0], from: '   ' }],
      },
    }),
    expects: 'Board payload is not a valid Mapsmith board',
  },
]

for (const { input, expects } of invalidSamples) {
  let error: string | null = null
  try {
    parseBoardFileText(input)
  } catch (thrown) {
    error = thrown instanceof Error ? thrown.message : String(thrown)
  }

  if (!error || !error.includes(expects)) {
    throw new Error(`Import smoke proof did not reject invalid input or error message changed: ${expects}`)
  }
}

console.log('Import smoke proof passed')

function firstConnectorCaseHasWarningForDuplicateId(warnings: string[], connectorId: string): boolean {
  return warnings.some((warning) =>
    warning.includes('duplicate connector id') && warning.includes(connectorId),
  )
}
