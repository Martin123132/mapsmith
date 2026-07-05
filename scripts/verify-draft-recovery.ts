import {
  AUTOSAVE_KEY,
  AUTOSAVE_VERSION,
  createBoardDraftRecord,
  parseBoardDraft,
  type BoardDraftRecord,
} from '../src/draftStorage.js'
import { isBoard } from '../src/boardFile.js'

const fixture: BoardDraftRecord['board'] = {
  name: 'Draft recovery fixture',
  nodes: [
    {
      id: 'draft-a',
      kind: 'rectangle',
      x: 20,
      y: 30,
      width: 120,
      height: 70,
      fill: '#dff3ff',
      stroke: '#1f2937',
      text: 'Node A',
      fontSize: 16,
    },
    {
      id: 'draft-b',
      kind: 'ellipse',
      x: 210,
      y: 30,
      width: 130,
      height: 78,
      fill: '#fff4d6',
      stroke: '#5f0f40',
      text: 'Node B',
      fontSize: 16,
    },
  ],
  connectors: [
    {
      id: 'draft-connector',
      from: 'draft-a',
      to: 'draft-b',
      fromPort: 'east',
      toPort: 'west',
      stroke: '#0f766e',
      label: 'draft',
      labelOffsetX: 3,
      labelOffsetY: -3,
      showLabel: true,
    },
  ],
}

const recovered = createBoardDraftRecord(fixture)
if (!isBoard(recovered.board)) {
  throw new Error('Created draft board is not a valid board')
}

if (recovered.version !== AUTOSAVE_VERSION) {
  throw new Error(`Expected draft version ${AUTOSAVE_VERSION}, got ${recovered.version}`)
}

if (recovered.type !== 'mapsmith-board-draft') {
  throw new Error('Draft type is not canonical')
}

if (!Number.isFinite(recovered.savedAt) || recovered.savedAt <= 0) {
  throw new Error('Draft savedAt timestamp is invalid')
}

if (AUTOSAVE_KEY !== 'mapsmith-board-draft-v1') {
  throw new Error('AUTOSAVE_KEY was changed from canonical localStorage key')
}

const parsedValid = parseBoardDraft(JSON.stringify(recovered))
if (!parsedValid) {
  throw new Error('parseBoardDraft did not parse canonical draft payload')
}

const invalidType = { ...recovered, type: 'mapsmith-old-draft' }
if (parseBoardDraft(JSON.stringify(invalidType)) !== null) {
  throw new Error('Invalid draft type should not parse')
}

const invalidVersion = { ...recovered, version: AUTOSAVE_VERSION + 1 }
if (parseBoardDraft(JSON.stringify(invalidVersion)) !== null) {
  throw new Error('Invalid draft version should not parse')
}

const invalidBoard = {
  ...recovered,
  board: { ...fixture, nodes: [{ ...fixture.nodes[0], width: 0 }] },
}
if (parseBoardDraft(JSON.stringify(invalidBoard)) !== null) {
  throw new Error('Invalid board content should not parse')
}

console.log('Draft recovery fixture passed')
