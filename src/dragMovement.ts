export type NodeStartPosition = {
  id: string
  x: number
  y: number
}

export type Point2D = {
  x: number
  y: number
}

export type DragMovementInput = {
  nodeIds: string[]
  nodeStartPositions: readonly NodeStartPosition[]
  startPoint: Point2D
  rawPoint: Point2D
  snapToGrid: boolean
  snapPoint: (point: Point2D) => Point2D
}

export type DraggedNodePosition = {
  id: string
  x: number
  y: number
}

export const resolveDraggedNodePositions = ({
  nodeIds,
  nodeStartPositions,
  startPoint,
  rawPoint,
  snapToGrid,
  snapPoint,
}: DragMovementInput): DraggedNodePosition[] => {
  const nodeStartPositionMap = new Map<string, NodeStartPosition>(
    nodeStartPositions.map((entry) => [entry.id, entry]),
  )
  const delta = {
    x: rawPoint.x - startPoint.x,
    y: rawPoint.y - startPoint.y,
  }

  return Array.from(new Set(nodeIds))
    .map((nodeId) => {
      const start = nodeStartPositionMap.get(nodeId)
      if (!start) {
        return null
      }

      const next = {
        x: start.x + delta.x,
        y: start.y + delta.y,
      }
      const snapped = snapToGrid ? snapPoint(next) : next
      return { id: nodeId, x: snapped.x, y: snapped.y }
    })
    .filter((entry): entry is DraggedNodePosition => Boolean(entry))
}
