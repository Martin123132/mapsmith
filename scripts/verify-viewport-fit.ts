import { fitViewportToBounds } from '../src/viewport.js'

const fit = (payload: Parameters<typeof fitViewportToBounds>[0]) => fitViewportToBounds(payload)
const fallback = { x: -365, y: -270, zoom: 1 }
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const expectApprox = (actual: number, expected: number, label: string, tolerance = 0.0001) => {
  if (Math.abs(actual - expected) > tolerance) {
    throw new Error(`${label} mismatch: expected ${expected}, got ${actual}`)
  }
}

const fitWithBounds = {
  bounds: { x: 40, y: 30, width: 220, height: 90 },
  viewport: { width: 960, height: 620 },
  minZoom: 0.35,
  maxZoom: 2.4,
  fallback,
}
const defaultFit = fit(fitWithBounds)
const expectedZoom = clamp(
  Math.min(fitWithBounds.viewport.width / (fitWithBounds.bounds.width * 1.15), fitWithBounds.viewport.height / (fitWithBounds.bounds.height * 1.15)),
  fitWithBounds.minZoom,
  fitWithBounds.maxZoom,
)
const expectedX = fitWithBounds.bounds.x + fitWithBounds.bounds.width / 2 - fitWithBounds.viewport.width / (2 * expectedZoom)
const expectedY = fitWithBounds.bounds.y + fitWithBounds.bounds.height / 2 - fitWithBounds.viewport.height / (2 * expectedZoom)

expectApprox(defaultFit.zoom, expectedZoom, 'zoom')
expectApprox(defaultFit.x, expectedX, 'x')
expectApprox(defaultFit.y, expectedY, 'y')

const emptyBoundsFit = fit({
  ...fitWithBounds,
  bounds: { x: 0, y: 0, width: 0, height: 50 },
})

if (JSON.stringify(emptyBoundsFit) !== JSON.stringify(fallback)) {
  throw new Error(`Zero width bounds should return fallback: ${JSON.stringify(emptyBoundsFit)}`)
}

const fallbackOnInvalidViewport = fit({
  ...fitWithBounds,
  bounds: { x: 0, y: 0, width: 120, height: 60 },
  viewport: { width: 0, height: 400 },
})

if (JSON.stringify(fallbackOnInvalidViewport) !== JSON.stringify(fallback)) {
  throw new Error(
    `Invalid viewport should return fallback: ${JSON.stringify(fallbackOnInvalidViewport)}`,
  )
}

const clippedZoomFit = fit({
  ...fitWithBounds,
  bounds: { x: -400000, y: -400000, width: 800000, height: 800000 },
  viewport: { width: 960, height: 620 },
})

if (Math.abs(clippedZoomFit.zoom - fitWithBounds.minZoom) > 0.0001) {
  throw new Error(`Expected min zoom clamp for huge board: ${clippedZoomFit.zoom}`)
}

console.log('Viewport fit proof passed')
