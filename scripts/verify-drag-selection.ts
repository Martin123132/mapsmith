import { resolveNodeDragSelection } from '../src/dragSelection.js'

const cases: Array<{
  selected: string[]
  clicked: string
  shiftKey: boolean
  expected: string[]
  label: string
}> = [
  {
    selected: ['a', 'b'],
    clicked: 'a',
    shiftKey: false,
    expected: ['a', 'b'],
    label: 'drag a selected node without shift keeps full selection',
  },
  {
    selected: ['a', 'b'],
    clicked: 'c',
    shiftKey: false,
    expected: ['c'],
    label: 'drag unselected node without shift isolates that node',
  },
  {
    selected: ['a', 'b'],
    clicked: 'b',
    shiftKey: true,
    expected: ['a'],
    label: 'shift-click selected node removes it from selection',
  },
  {
    selected: ['a', 'b'],
    clicked: 'c',
    shiftKey: true,
    expected: ['a', 'b', 'c'],
    label: 'shift-click unselected node adds it to selection',
  },
  {
    selected: ['a'],
    clicked: 'a',
    shiftKey: true,
    expected: ['a'],
    label: 'shift-click single selected node in single-item selection keeps fallback',
  },
  {
    selected: [],
    clicked: 'x',
    shiftKey: true,
    expected: ['x'],
    label: 'shift-click with no selection keeps clicked node',
  },
  {
    selected: ['a', 'a', 'b'],
    clicked: 'b',
    shiftKey: false,
    expected: ['a', 'b'],
    label: 'duplicate selected ids are deduplicated before selection resolution',
  },
]

for (const testCase of cases) {
  const selection = resolveNodeDragSelection({
    selectedNodeIds: testCase.selected,
    clickedNodeId: testCase.clicked,
    shiftKey: testCase.shiftKey,
  })

  if (selection.nodeIds.length !== testCase.expected.length || !selection.nodeIds.every((id, index) => id === testCase.expected[index])) {
    throw new Error(`Drag selection mismatch (${testCase.label}). expected ${JSON.stringify(testCase.expected)}, got ${JSON.stringify(selection.nodeIds)}`)
  }
}

console.log('Node drag selection fixture passed')
