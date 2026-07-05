import type { Connector, DiagramNode, PortName } from '../src/boardFile.js'
import {
  choosePortToward,
  choosePortTowardPoint,
  oppositePort,
  resolveConnectorPortSummary,
  resolveConnectorPorts,
} from '../src/connectorPorts.js'
import { createConnectorPath, getConnectorLabelPoint } from '../src/connectorRouting.js'

const fail = (message: string) => {
  throw new Error(`Connector routing proof failed: ${message}`)
}

const node = (id: string, x: number, y: number, width: number, height: number): DiagramNode => ({
  id,
  kind: 'rectangle',
  x,
  y,
  width,
  height,
  fill: '#dff3ff',
  stroke: '#111827',
  text: id,
  fontSize: 16,
})

const nodeEast: DiagramNode = node('A', 0, 0, 120, 60)
const nodeWest: DiagramNode = node('B', 260, 0, 120, 60)
const nodeNorth: DiagramNode = node('C', 120, -180, 120, 60)
const nodeSouth: DiagramNode = node('D', 120, 180, 120, 60)

const getPortPoint = (item: DiagramNode, port: PortName): { x: number; y: number } => {
  const cx = item.x + item.width / 2
  const cy = item.y + item.height / 2
  if (port === 'north') {
    return { x: cx, y: item.y }
  }
  if (port === 'east') {
    return { x: item.x + item.width, y: cy }
  }
  if (port === 'south') {
    return { x: cx, y: item.y + item.height }
  }
  return { x: item.x, y: cy }
}

const defaultPorts = resolveConnectorPorts({
  from: nodeEast,
  to: nodeWest,
})
if (defaultPorts.fromPort !== 'east' || defaultPorts.toPort !== 'west') {
  fail(`Expected A→B default ports to resolve to east/west, got ${defaultPorts.fromPort}/${defaultPorts.toPort}`)
}

const explicitFromPorts = resolveConnectorPorts({
  from: nodeEast,
  to: nodeWest,
  fromPort: 'north',
})
if (explicitFromPorts.fromPort !== 'north' || explicitFromPorts.toPort !== 'south') {
  fail(`Expected explicit north fromPort to force south target, got ${explicitFromPorts.fromPort}/${explicitFromPorts.toPort}`)
}

const explicitToPorts = resolveConnectorPorts({
  from: nodeEast,
  to: nodeWest,
  toPort: 'north',
})
if (explicitToPorts.fromPort !== 'east' || explicitToPorts.toPort !== 'north') {
  fail(`Expected explicit north toPort to be preserved, got ${explicitToPorts.fromPort}/${explicitToPorts.toPort}`)
}

if (resolveConnectorPortSummary({ connector: { id: 'c', from: 'A', to: 'B', stroke: '#f97316' }, from: nodeEast, to: nodeWest }).fromPort !== 'east') {
  fail('resolveConnectorPortSummary should keep defaults for unnamed ports')
}

const explicitSummaryConnector: Connector = {
  id: 'c-2',
  from: 'A',
  to: 'B',
  fromPort: 'south',
  toPort: 'north',
  stroke: '#0f766e',
}

const explicitSummary = resolveConnectorPortSummary({
  connector: explicitSummaryConnector,
  from: nodeEast,
  to: nodeWest,
})
if (explicitSummary.fromPort !== 'south' || explicitSummary.toPort !== 'north') {
  fail(`Expected explicit port summary to stay explicit, got ${explicitSummary.fromPort}/${explicitSummary.toPort}`)
}

const northPort = choosePortToward(nodeEast, nodeNorth)
if (northPort !== 'north') {
  fail(`Expected A→C port to be north, got ${northPort}`)
}

const southPort = choosePortToward(nodeEast, nodeSouth)
if (southPort !== 'south') {
  fail(`Expected A→D port to be south, got ${southPort}`)
}

const eastPort = choosePortTowardPoint(nodeEast, { x: nodeEast.x + 300, y: nodeEast.y + 10 })
if (eastPort !== 'east') {
  fail(`Expected point to the right to map east, got ${eastPort}`)
}

const westPort = choosePortTowardPoint(nodeEast, { x: nodeEast.x - 40, y: nodeEast.y + 10 })
if (westPort !== 'west') {
  fail(`Expected point to the left to map west, got ${westPort}`)
}

if (oppositePort('north') !== 'south' || oppositePort('east') !== 'west' || oppositePort('south') !== 'north' || oppositePort('west') !== 'east') {
  fail('Opposite port map must be deterministic and complete')
}

const start = getPortPoint(nodeEast, defaultPorts.fromPort)
const end = getPortPoint(nodeWest, defaultPorts.toPort)
const routeA = createConnectorPath(start, end, defaultPorts.fromPort, defaultPorts.toPort)
const routeB = createConnectorPath(start, end, defaultPorts.fromPort, defaultPorts.toPort)
if (routeA !== routeB) {
  fail('Connector path generation must be deterministic')
}

if (!routeA.includes('L')) {
  fail('Connector routing should emit explicit segments when ports are set')
}

const midpoint = getConnectorLabelPoint(start, end, defaultPorts.fromPort, defaultPorts.toPort)
if (!Number.isFinite(midpoint.x) || !Number.isFinite(midpoint.y)) {
  fail('Connector label point must be numeric')
}

console.log('Connector routing proof passed')
