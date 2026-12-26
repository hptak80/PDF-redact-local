import type { NormalizedRect, Point, Rect, Size } from './types'
import { MIN_REDACTION_SIZE } from './types'

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function normalizeRect(rect: Rect): Rect {
  const x = rect.width < 0 ? rect.x + rect.width : rect.x
  const y = rect.height < 0 ? rect.y + rect.height : rect.y
  return {
    x,
    y,
    width: Math.abs(rect.width),
    height: Math.abs(rect.height),
  }
}

export function clampRectToUnit(rect: Rect): NormalizedRect {
  const normalized = normalizeRect(rect)
  const x = clamp(normalized.x, 0, 1)
  const y = clamp(normalized.y, 0, 1)
  const right = clamp(normalized.x + normalized.width, 0, 1)
  const bottom = clamp(normalized.y + normalized.height, 0, 1)
  return {
    x,
    y,
    width: Math.max(0, right - x),
    height: Math.max(0, bottom - y),
  }
}

export function isUsableRect(rect: Rect, minSize = MIN_REDACTION_SIZE): boolean {
  return rect.width >= minSize && rect.height >= minSize
}

export function rectsIntersect(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  )
}

export function pointInRect(point: Point, rect: Rect): boolean {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  )
}

export function clientPointToNormalized(
  clientX: number,
  clientY: number,
  bounds: { left: number; top: number; width: number; height: number },
): Point {
  if (bounds.width <= 0 || bounds.height <= 0) {
    return { x: 0, y: 0 }
  }
  return {
    x: clamp((clientX - bounds.left) / bounds.width, 0, 1),
    y: clamp((clientY - bounds.top) / bounds.height, 0, 1),
  }
}

export function normalizedRectToPixels(rect: NormalizedRect, size: Size): Rect {
  return {
    x: rect.x * size.width,
    y: rect.y * size.height,
    width: rect.width * size.width,
    height: rect.height * size.height,
  }
}

export function pixelsToNormalizedRect(rect: Rect, size: Size): NormalizedRect {
  if (size.width <= 0 || size.height <= 0) {
    return { x: 0, y: 0, width: 0, height: 0 }
  }
  return clampRectToUnit({
    x: rect.x / size.width,
    y: rect.y / size.height,
    width: rect.width / size.width,
    height: rect.height / size.height,
  })
}

export function pdfRectToNormalized(
  pdfRect: { xMin: number; yMin: number; xMax: number; yMax: number },
  viewport: {
    width: number
    height: number
    convertToViewportPoint: (x: number, y: number) => number[]
  },
): NormalizedRect {
  const corners = [
    viewport.convertToViewportPoint(pdfRect.xMin, pdfRect.yMin),
    viewport.convertToViewportPoint(pdfRect.xMin, pdfRect.yMax),
    viewport.convertToViewportPoint(pdfRect.xMax, pdfRect.yMin),
    viewport.convertToViewportPoint(pdfRect.xMax, pdfRect.yMax),
  ]

  const xs = corners.map((corner) => corner[0] ?? 0)
  const ys = corners.map((corner) => corner[1] ?? 0)
  const left = Math.min(...xs)
  const right = Math.max(...xs)
  const top = Math.min(...ys)
  const bottom = Math.max(...ys)

  return pixelsToNormalizedRect(
    {
      x: left,
      y: top,
      width: right - left,
      height: bottom - top,
    },
    { width: viewport.width, height: viewport.height },
  )
}

export function expandNormalizedRect(
  rect: NormalizedRect,
  padding: number,
): NormalizedRect {
  return clampRectToUnit({
    x: rect.x - padding,
    y: rect.y - padding,
    width: rect.width + padding * 2,
    height: rect.height + padding * 2,
  })
}

export function moveNormalizedRect(
  rect: NormalizedRect,
  dx: number,
  dy: number,
): NormalizedRect {
  return clampRectToUnit({
    x: clamp(rect.x + dx, 0, 1 - rect.width),
    y: clamp(rect.y + dy, 0, 1 - rect.height),
    width: rect.width,
    height: rect.height,
  })
}

export type ResizeHandle =
  | 'n'
  | 's'
  | 'e'
  | 'w'
  | 'ne'
  | 'nw'
  | 'se'
  | 'sw'

export function resizeNormalizedRect(
  rect: NormalizedRect,
  handle: ResizeHandle,
  point: Point,
  minSize = MIN_REDACTION_SIZE,
): NormalizedRect {
  let left = rect.x
  let top = rect.y
  let right = rect.x + rect.width
  let bottom = rect.y + rect.height

  if (handle.includes('w')) left = point.x
  if (handle.includes('e')) right = point.x
  if (handle.includes('n')) top = point.y
  if (handle.includes('s')) bottom = point.y

  const next = clampRectToUnit({
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  })

  if (next.width < minSize) {
    if (handle.includes('w')) {
      next.x = clamp(right - minSize, 0, 1 - minSize)
    }
    next.width = minSize
  }
  if (next.height < minSize) {
    if (handle.includes('n')) {
      next.y = clamp(bottom - minSize, 0, 1 - minSize)
    }
    next.height = minSize
  }

  return clampRectToUnit(next)
}

export function dpiToScale(dpi: number): number {
  return dpi / 72
}

export function unionNormalizedRects(rects: NormalizedRect[]): NormalizedRect | null {
  if (rects.length === 0) return null
  let left = 1
  let top = 1
  let right = 0
  let bottom = 0
  for (const rect of rects) {
    left = Math.min(left, rect.x)
    top = Math.min(top, rect.y)
    right = Math.max(right, rect.x + rect.width)
    bottom = Math.max(bottom, rect.y + rect.height)
  }
  return clampRectToUnit({
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  })
}
