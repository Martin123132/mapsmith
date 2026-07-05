export type NodeStartPosition = {
  id: string
  x: number
  y: number
  width?: number
  height?: number
}

export type Point2D = {
  x: number
  y: number
}

export type DragWorkspaceBounds = {
  minX: number
  maxX: number
  minY: number
  maxY: number
}

export type DragMovementInput = {
  nodeIds: string[]
  nodeStartPositions: readonly NodeStartPosition[]
  startPoint: Point2D
  rawPoint: Point2D
  snapToGrid: boolean
  snapPoint: (point: Point2D) => Point2D
  workspaceBounds?: DragWorkspaceBounds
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
  workspaceBounds,
}: DragMovementInput): DraggedNodePosition[] => {
  const nodeStartPositionMap = new Map<string, NodeStartPosition>(
    nodeStartPositions.map((entry) => [entry.id, entry]),
  )
  let delta = {
    x: rawPoint.x - startPoint.x,
    y: rawPoint.y - startPoint.y,
  }

  if (workspaceBounds) {
    const selectionStarts = Array.from(new Set(nodeIds))
      .map((nodeId) => nodeStartPositionMap.get(nodeId))
      .filter((entry): entry is NodeStartPosition => Boolean(entry))
    if (selectionStarts.length > 0) {
      const minX = Math.min(...selectionStarts.map((entry) => entry.x))
      const minY = Math.min(...selectionStarts.map((entry) => entry.y))
      const maxX = Math.max(
        ...selectionStarts.map((entry) => entry.x + (entry.width ?? 0)),
      )
      const maxY = Math.max(
        ...selectionStarts.map((entry) => entry.y + (entry.height ?? 0)),
      )
      const deltaMinX = workspaceBounds.minX - minX
      const deltaMaxX = workspaceBounds.maxX - maxX
      const deltaMinY = workspaceBounds.minY - minY
      const deltaMaxY = workspaceBounds.maxY - maxY

      delta = {
        x: Math.min(deltaMaxX, Math.max(deltaMinX, delta.x)),
        y: Math.min(deltaMaxY, Math.max(deltaMinY, delta.y)),
      }
    }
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
