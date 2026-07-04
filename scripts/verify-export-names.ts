import {
  buildExportNames,
  buildExportSequenceKey,
  buildExportTimeStem,
  nextExportSequence,
  sanitizeExportStem,
} from '../src/exportNaming.js'

const stemExpectations: Array<{ input: string; expected: string }> = [
  { input: 'Mapsmith demo board', expected: 'mapsmith-demo-board' },
  { input: '  Subscription Tax!! ', expected: 'subscription-tax' },
  { input: 'My/Complex: Board Name', expected: 'my-complex-board-name' },
  { input: 'file.name.with.dots', expected: 'file-name-with' },
  { input: '   ', expected: 'mapsmith-board' },
]

for (const { input, expected } of stemExpectations) {
  const actual = sanitizeExportStem(input)
  if (actual !== expected) {
    throw new Error(`sanitizeExportStem("${input}") => ${actual} (expected ${expected})`)
  }
}

const now = new Date('2026-07-04T12:34:56.789Z')
const stem = sanitizeExportStem('Release board 01')
const stamp = buildExportTimeStem(now)
const names = buildExportNames(stem, stamp)

if (stamp !== '2026-07-04-12-34-56') {
  throw new Error(`buildExportTimeStem expected "2026-07-04-12-34-56", got ${stamp}`)
}

if (names.mapsmith !== 'release-board-01-2026-07-04-12-34-56.mapsmith') {
  throw new Error(`mapsmith filename mismatch: ${names.mapsmith}`)
}

if (names.png !== 'release-board-01-2026-07-04-12-34-56.png') {
  throw new Error(`png filename mismatch: ${names.png}`)
}

if (names.svg !== 'release-board-01-2026-07-04-12-34-56.svg') {
  throw new Error(`svg filename mismatch: ${names.svg}`)
}

if (!names.mapsmith.endsWith('.mapsmith') || !names.png.endsWith('.png') || !names.svg.endsWith('.svg')) {
  throw new Error(`Export filenames must include expected extensions: ${JSON.stringify(names)}`)
}

const sequenceState: Record<string, number> = {}
const first = buildExportNames('Mapsmith collision board', stamp, nextExportSequence(sequenceState, buildExportSequenceKey('Mapsmith collision board', stamp)))
const second = buildExportNames('Mapsmith collision board', stamp, nextExportSequence(sequenceState, buildExportSequenceKey('Mapsmith collision board', stamp)))

if (first.mapsmith === second.mapsmith || first.png === second.png || first.svg === second.svg) {
  throw new Error('Expected collision-safe naming to produce unique filenames')
}

if (!second.mapsmith.endsWith('-2.mapsmith') || !second.png.endsWith('-2.png') || !second.svg.endsWith('-2.svg')) {
  throw new Error(`Expected collision-safe filenames to include sequence suffix: ${JSON.stringify(second)}`)
}

console.log('Export naming proof passed')
