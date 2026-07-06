import type { DiagramNode } from './boardFile.js'

export type AlignmentCommand = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom'

type Bounds = {
  left: number
  right: number
  top: number
  bottom: number
  centerX: number
  centerY: number
}

const getSelectionBounds = (nodes: readonly DiagramNode[]): Bounds => {
  const left = Math.min(...nodes.map((node) => node.x))
  const right = Math.max(...nodes.map((node) => node.x + node.width))
  const top = Math.min(...nodes.map((node) => node.y))
  const bottom = Math.max(...nodes.map((node) => node.y + node.height))

  return {
    left,
    right,
    top,
    bottom,
    centerX: left + (right - left) / 2,
    centerY: top + (bottom - top) / 2,
  }
}

export const alignNodes = (
  nodes: readonly DiagramNode[],
  selectedNodeIds: readonly string[],
  command: AlignmentCommand,
): DiagramNode[] => {
  const selectedIdSet = new Set(selectedNodeIds)
  const selectedNodes = nodes.filter((node) => selectedIdSet.has(node.id))

  if (selectedNodes.length < 2) {
    return [...nodes]
  }

  const bounds = getSelectionBounds(selectedNodes)

  return nodes.map((node) => {
    if (!selectedIdSet.has(node.id)) {
      return node
    }

    if (command === 'left') {
      return { ...node, x: bounds.left }
    }

    if (command === 'center') {
      return { ...node, x: bounds.centerX - node.width / 2 }
    }

    if (command === 'right') {
      return { ...node, x: bounds.right - node.width }
    }

    if (command === 'top') {
      return { ...node, y: bounds.top }
    }

    if (command === 'middle') {
      return { ...node, y: bounds.centerY - node.height / 2 }
    }

    return { ...node, y: bounds.bottom - node.height }
  })
}
