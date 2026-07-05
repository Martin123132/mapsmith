export type WorldRect = {
  x: number
  y: number
  width: number
  height: number
}

export type ViewportSize = {
  width: number
  height: number
}

export type ViewTransform = {
  x: number
  y: number
  zoom: number
}

export type ViewFitInput = {
  bounds: WorldRect
  viewport: ViewportSize
  minZoom: number
  maxZoom: number
  padding?: number
  fallback: ViewTransform
}

const DEFAULT_FIT_PADDING = 1.15

const clamp = (value: number, min: number, max: number) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min

const isValidPositiveNumber = (value: number) => Number.isFinite(value) && value > 0

export const fitViewportToBounds = ({
  bounds,
  viewport,
  minZoom,
  maxZoom,
  padding = DEFAULT_FIT_PADDING,
  fallback,
}: ViewFitInput): ViewTransform => {
  if (
    !isValidPositiveNumber(bounds.width) ||
    !isValidPositiveNumber(bounds.height) ||
    !isValidPositiveNumber(viewport.width) ||
    !isValidPositiveNumber(viewport.height) ||
    !Number.isFinite(minZoom) ||
    !Number.isFinite(maxZoom)
  ) {
    return fallback
  }

  const normalizedPadding = isValidPositiveNumber(padding) ? padding : DEFAULT_FIT_PADDING
  const widthWithPadding = bounds.width * normalizedPadding
  const heightWithPadding = bounds.height * normalizedPadding
  const nextZoom = clamp(
    Math.min(viewport.width / widthWithPadding, viewport.height / heightWithPadding),
    minZoom,
    maxZoom,
  )

  return {
    x: bounds.x + bounds.width / 2 - viewport.width / (2 * nextZoom),
    y: bounds.y + bounds.height / 2 - viewport.height / (2 * nextZoom),
    zoom: nextZoom,
  }
}
