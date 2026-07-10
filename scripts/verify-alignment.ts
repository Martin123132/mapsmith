import { readFile } from 'node:fs/promises'
import {
  alignNodes,
  distributeNodes,
  type AlignmentCommand,
  type DistributionCommand,
} from '../src/alignment.js'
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

const distributionNodes: DiagramNode[] = [
  { ...nodes[0], id: 'first', x: 10, y: 30, width: 100, height: 40 },
  { ...nodes[0], id: 'middle', x: 170, y: 160, width: 40, height: 30 },
  { ...nodes[1], id: 'last', x: 300, y: 290, width: 80, height: 60 },
  { ...nodes[2], id: 'observer' },
]
const distributionSelection = ['first', 'middle', 'last']
const distributionOriginalJson = JSON.stringify(distributionNodes)
const expectedDistributionPositions: Record<
  DistributionCommand,
  Array<{ id: string; x: number; y: number }>
> = {
  horizontal: [
    { id: 'first', x: 10, y: 30 },
    { id: 'middle', x: 185, y: 160 },
    { id: 'last', x: 300, y: 290 },
  ],
  vertical: [
    { id: 'first', x: 10, y: 30 },
    { id: 'middle', x: 170, y: 165 },
    { id: 'last', x: 300, y: 290 },
  ],
}

for (const command of ['horizontal', 'vertical'] as DistributionCommand[]) {
  const distributed = distributeNodes(distributionNodes, distributionSelection, command)
  for (const expectedNode of expectedDistributionPositions[command]) {
    const actual = distributed.find((node) => node.id === expectedNode.id)
    if (!actual || actual.x !== expectedNode.x || actual.y !== expectedNode.y) {
      throw new Error(
        `Unexpected ${command} distribution for ${expectedNode.id}: ${JSON.stringify(actual)}`,
      )
    }
  }

  const observer = distributed.find((node) => node.id === 'observer')
  if (!observer || observer.x !== 500 || observer.y !== 500) {
    throw new Error(`${command} distribution moved an unselected node`)
  }
}

if (JSON.stringify(distributionNodes) !== distributionOriginalJson) {
  throw new Error('distributeNodes mutated input nodes')
}

const twoNodeDistribution = distributeNodes(distributionNodes, ['first', 'last'], 'horizontal')
if (JSON.stringify(twoNodeDistribution) !== distributionOriginalJson) {
  throw new Error('distributeNodes should not move fewer than three selected nodes')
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
  'Distribute selection',
  'distributionLabels.horizontal',
  'distributionLabels.vertical',
  "distributeSelectedNodes('horizontal')",
  "distributeSelectedNodes('vertical')",
]

for (const snippet of requiredUiText) {
  if (!appText.includes(snippet)) {
    throw new Error(`App.tsx missing alignment UI snippet: ${snippet}`)
  }
}

console.log('Alignment fixture passed')
