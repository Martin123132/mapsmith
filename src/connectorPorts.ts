import type { Connector, DiagramNode, PortName } from './boardFile.js'

export type Point = {
  x: number
  y: number
}

export type ResolveConnectorPortsInput = {
  from: DiagramNode
  to: DiagramNode
  fromPort?: PortName
  toPort?: PortName
}

export const choosePortToward = (from: DiagramNode, to: DiagramNode): PortName => {
  const fromCenter = {
    x: from.x + from.width / 2,
    y: from.y + from.height / 2,
  }
  const toCenter = {
    x: to.x + to.width / 2,
    y: to.y + to.height / 2,
  }
  const dx = toCenter.x - fromCenter.x
  const dy = toCenter.y - fromCenter.y

  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 'east' : 'west'
  }

  return dy >= 0 ? 'south' : 'north'
}

export const choosePortTowardPoint = (from: DiagramNode, point: Point): PortName => {
  const fromCenter = {
    x: from.x + from.width / 2,
    y: from.y + from.height / 2,
  }
  const dx = point.x - fromCenter.x
  const dy = point.y - fromCenter.y

  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 'east' : 'west'
  }

  return dy >= 0 ? 'south' : 'north'
}

export const oppositePort = (port: PortName): PortName => {
  if (port === 'north') {
    return 'south'
  }

  if (port === 'east') {
    return 'west'
  }

  if (port === 'south') {
    return 'north'
  }

  return 'east'
}

export const resolveConnectorPorts = ({
  from,
  to,
  fromPort,
  toPort,
}: ResolveConnectorPortsInput): { fromPort: PortName; toPort: PortName } => {
  const resolvedFromPort = fromPort ?? choosePortToward(from, to)
  return {
    fromPort: resolvedFromPort,
    toPort: toPort ?? oppositePort(resolvedFromPort),
  }
}

export const resolveConnectorPortSummary = ({ connector, from, to }: {
  connector: Connector
  from: DiagramNode
  to: DiagramNode
}) => {
  const ports = resolveConnectorPorts({ from, to, fromPort: connector.fromPort, toPort: connector.toPort })
  return {
    fromPort: ports.fromPort,
    toPort: ports.toPort,
  }
}
