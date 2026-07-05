export type DragSelectionInput = {
  selectedNodeIds: readonly string[]
  clickedNodeId: string
  shiftKey: boolean
}

export type DragSelection = {
  nodeIds: string[]
}

export const resolveNodeDragSelection = ({
  selectedNodeIds,
  clickedNodeId,
  shiftKey,
}: DragSelectionInput): DragSelection => {
  const baseSelection = Array.from(new Set(selectedNodeIds.length > 0 ? selectedNodeIds : [clickedNodeId]))
  const isSelectedNode = baseSelection.includes(clickedNodeId)

  const nextSelection = (() => {
    if (!shiftKey) {
      return isSelectedNode ? baseSelection : [clickedNodeId]
    }

    const next = isSelectedNode
      ? baseSelection.filter((candidateId) => candidateId !== clickedNodeId)
      : [...baseSelection, clickedNodeId]

    return next.length > 0 ? next : [clickedNodeId]
  })()

  return {
    nodeIds: Array.from(new Set(nextSelection)),
  }
}
