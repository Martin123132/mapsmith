import { snapPoint } from '../src/snapGrid.js'
import {
  resolveDraggedNodePositions,
  type NodeStartPosition,
} from '../src/dragMovement.js'

const failures: string[] = []

const assert = (condition: boolean, message: string) => {
  if (!condition) {
    failures.push(message)
  }
}

const baseStartPositions: readonly NodeStartPosition[] = [
  { id: 'a', x: 10, y: 15, width: 40, height: 20 },
  { id: 'b', x: 50, y: 40, width: 60, height: 30 },
  { id: 'c', x: 120, y: 90, width: 80, height: 24 },
]

const unsnapped = resolveDraggedNodePositions({
  nodeIds: ['a', 'b'],
  nodeStartPositions: baseStartPositions,
  startPoint: { x: 30, y: 25 },
  rawPoint: { x: 45, y: 40 },
  snapToGrid: false,
  snapPoint,
})
const unsnappedMap = new Map(unsnapped.map((position) => [position.id, position]))

assert(unsnapped.length === 2, 'only selected nodes should be returned in unsnapped fixture')
assert(unsnappedMap.get('a')?.x === 25, 'node a X should move by delta 15')
assert(unsnappedMap.get('a')?.y === 30, 'node a Y should move by delta 15')
assert(unsnappedMap.get('b')?.x === 65, 'node b X should move by delta 15')
assert(unsnappedMap.get('b')?.y === 55, 'node b Y should move by delta 15')
assert(!unsnappedMap.has('c'), 'node c should not be part of the movement result')

const snapped = resolveDraggedNodePositions({
  nodeIds: ['a', 'c'],
  nodeStartPositions: baseStartPositions,
  startPoint: { x: 10, y: 10 },
  rawPoint: { x: 27, y: 67 },
  snapToGrid: true,
  snapPoint,
})
const snappedMap = new Map(snapped.map((position) => [position.id, position]))

assert(snappedMap.get('a')?.x === 20, 'node a X should snap to 20 when moved 17px right')
assert(snappedMap.get('a')?.y === 80, 'node a Y should snap to 80 when moved 57px down')
assert(snappedMap.get('c')?.x === 140, 'node c X should snap to 140 when selected')
assert(snappedMap.get('c')?.y === 140, 'node c Y should snap to 140 when selected')

const bounded = resolveDraggedNodePositions({
  nodeIds: ['a', 'b'],
  nodeStartPositions: baseStartPositions,
  startPoint: { x: 10, y: 10 },
  rawPoint: { x: 150, y: 180 },
  snapToGrid: false,
  snapPoint,
  workspaceBounds: {
    minX: 0,
    maxX: 130,
    minY: 0,
    maxY: 170,
  },
})
const boundedMap = new Map(bounded.map((position) => [position.id, position]))

assert(
  boundedMap.get('a')?.x === 30,
  'bounded drag should clamp left-right movement to workspace extent',
)
assert(
  boundedMap.get('a')?.y === 115,
  'bounded drag should clamp up-down movement to workspace extent',
)
assert(
  boundedMap.get('b')?.x === 70,
  'bounded drag should preserve selection-relative X offset after clamping',
)
assert(
  boundedMap.get('b')?.y === 140,
  'bounded drag should preserve offset while clamping movement',
)

const deduped = resolveDraggedNodePositions({
  nodeIds: ['a', 'a', 'b'],
  nodeStartPositions: baseStartPositions,
  startPoint: { x: 10, y: 10 },
  rawPoint: { x: 10, y: 10 },
  snapToGrid: false,
  snapPoint,
})

assert(deduped.length === 2, 'duplicate selected ids should be deduplicated')
assert(deduped.every((entry) => entry.id === 'a' || entry.id === 'b'), 'deduped movement should only include known node ids')

const missing = resolveDraggedNodePositions({
  nodeIds: ['ghost', 'a'],
  nodeStartPositions: baseStartPositions,
  startPoint: { x: 10, y: 10 },
  rawPoint: { x: 20, y: 20 },
  snapToGrid: false,
  snapPoint,
})
const missingMap = new Map(missing.map((position) => [position.id, position]))

assert(missingMap.size === 1, 'unknown node ids should be ignored without including missing start entries')
assert(missingMap.has('a'), 'known node should still move when unknown ids are also present')
assert(!missingMap.has('ghost'), 'unknown node should not appear in movement results')

if (failures.length > 0) {
  console.error(failures.map((failure) => `- ${failure}`).join('\n'))
  process.exit(1)
}

console.log('Drag movement fixture passed')
