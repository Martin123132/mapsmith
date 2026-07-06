import { readFile } from 'node:fs/promises'
import { alignNodes, type AlignmentCommand } from '../src/alignment.js'
import type { DiagramNode } from '../src/boardFile.js'

const nodes: DiagramNode[] = [
  {
    id: 'left',
    kind: 'rectangle',
    x: 10,
    y: 30,
    width: 100,
    height: 40,
    fill: '#ffffff',
    stroke: '#111827',
    text: 'Left',
    fontSize: 16,
  },
  {
    id: 'right',
    kind: 'rectangle',
    x: 240,
    y: 90,
    width: 80,
    height: 60,
    fill: '#ffffff',
    stroke: '#111827',
    text: 'Right',
    fontSize: 16,
  },
  {
    id: 'observer',
    kind: 'ellipse',
    x: 500,
    y: 500,
    width: 120,
    height: 80,
    fill: '#ffffff',
    stroke: '#111827',
    text: 'Observer',
    fontSize: 16,
  },
]

const selected = ['left', 'right']
const originalJson = JSON.stringify(nodes)

const expectedPositions: Record<AlignmentCommand, Array<{ id: string; x: number; y: number }>> = {
  left: [
    { id: 'left', x: 10, y: 30 },
    { id: 'right', x: 10, y: 90 },
  ],
  center: [
    { id: 'left', x: 115, y: 30 },
    { id: 'right', x: 125, y: 90 },
  ],
  right: [
    { id: 'left', x: 220, y: 30 },
    { id: 'right', x: 240, y: 90 },
  ],
  top: [
    { id: 'left', x: 10, y: 30 },
    { id: 'right', x: 240, y: 30 },
  ],
  middle: [
    { id: 'left', x: 10, y: 70 },
    { id: 'right', x: 240, y: 60 },
  ],
  bottom: [
    { id: 'left', x: 10, y: 110 },
    { id: 'right', x: 240, y: 90 },
  ],
}

for (const [command, expected] of Object.entries(expectedPositions) as Array<
  [AlignmentCommand, Array<{ id: string; x: number; y: number }>]
>) {
  const aligned = alignNodes(nodes, selected, command)
  for (const expectedNode of expected) {
    const actual = aligned.find((node) => node.id === expectedNode.id)
    if (!actual || actual.x !== expectedNode.x || actual.y !== expectedNode.y) {
      throw new Error(
        `Unexpected ${command} alignment for ${expectedNode.id}: ${JSON.stringify(actual)}`,
      )
    }
  }

  const observer = aligned.find((node) => node.id === 'observer')
  if (!observer || observer.x !== 500 || observer.y !== 500) {
    throw new Error(`${command} alignment moved an unselected node`)
  }
}

if (JSON.stringify(nodes) !== originalJson) {
  throw new Error('alignNodes mutated input nodes')
}

const singleSelection = alignNodes(nodes, ['left'], 'right')
if (JSON.stringify(singleSelection) !== originalJson) {
  throw new Error('alignNodes should not move a single selected node')
}

const appText = await readFile('src/App.tsx', 'utf8')
const requiredUiText = [
  'aria-label="Multi-select alignment"',
  'Align selection',
  'alignmentLabels.left',
  'alignmentLabels.center',
  'alignmentLabels.right',
  'alignmentLabels.top',
  'alignmentLabels.middle',
  'alignmentLabels.bottom',
  "alignSelectedNodes('left')",
  "alignSelectedNodes('center')",
  "alignSelectedNodes('right')",
  "alignSelectedNodes('top')",
  "alignSelectedNodes('middle')",
  "alignSelectedNodes('bottom')",
]

for (const snippet of requiredUiText) {
  if (!appText.includes(snippet)) {
    throw new Error(`App.tsx missing alignment UI snippet: ${snippet}`)
  }
}

console.log('Alignment fixture passed')
