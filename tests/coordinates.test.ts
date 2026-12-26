import { describe, expect, it } from 'vitest'
import {
  clampRectToUnit,
  clientPointToNormalized,
  dpiToScale,
  moveNormalizedRect,
  normalizedRectToPixels,
  pdfRectToNormalized,
  pixelsToNormalizedRect,
  resizeNormalizedRect,
} from '../src/lib/coordinates'

describe('coordinate mapping', () => {
  it('maps client points into normalized page space', () => {
    const point = clientPointToNormalized(150, 80, {
      left: 50,
      top: 20,
      width: 200,
      height: 100,
    })
    expect(point).toEqual({ x: 0.5, y: 0.6 })
  })

  it('round-trips normalized rectangles through pixel space', () => {
    const rect = { x: 0.1, y: 0.2, width: 0.3, height: 0.4 }
    const pixels = normalizedRectToPixels(rect, { width: 200, height: 100 })
    expect(pixels).toEqual({ x: 20, y: 20, width: 60, height: 40 })
    const roundTrip = pixelsToNormalizedRect(pixels, { width: 200, height: 100 })
    expect(roundTrip.x).toBeCloseTo(rect.x)
    expect(roundTrip.y).toBeCloseTo(rect.y)
    expect(roundTrip.width).toBeCloseTo(rect.width)
    expect(roundTrip.height).toBeCloseTo(rect.height)
  })

  it('converts PDF user-space rectangles with a flipped viewport', () => {
    const viewport = {
      width: 200,
      height: 100,
      convertToViewportPoint(x: number, y: number) {
        return [x * 2, 100 - y * 2]
      },
    }
    const normalized = pdfRectToNormalized(
      { xMin: 10, yMin: 10, xMax: 30, yMax: 20 },
      viewport,
    )
    expect(normalized.x).toBeCloseTo(0.1)
    expect(normalized.y).toBeCloseTo(0.6)
    expect(normalized.width).toBeCloseTo(0.2)
    expect(normalized.height).toBeCloseTo(0.2)
  })

  it('clamps, moves, and resizes boxes inside the page', () => {
    const clamped = clampRectToUnit({ x: -0.2, y: 0.9, width: 0.5, height: 0.4 })
    expect(clamped.x).toBeCloseTo(0)
    expect(clamped.y).toBeCloseTo(0.9)
    expect(clamped.width).toBeCloseTo(0.3)
    expect(clamped.height).toBeCloseTo(0.1)

    const moved = moveNormalizedRect(
      { x: 0.8, y: 0.8, width: 0.15, height: 0.1 },
      0.2,
      0.2,
    )
    expect(moved.x).toBeCloseTo(0.85)
    expect(moved.y).toBeCloseTo(0.9)
    expect(moved.width).toBeCloseTo(0.15)
    expect(moved.height).toBeCloseTo(0.1)

    const resized = resizeNormalizedRect(
      { x: 0.2, y: 0.2, width: 0.2, height: 0.2 },
      'se',
      { x: 0.5, y: 0.55 },
    )
    expect(resized.x).toBeCloseTo(0.2)
    expect(resized.y).toBeCloseTo(0.2)
    expect(resized.width).toBeCloseTo(0.3)
    expect(resized.height).toBeCloseTo(0.35)
  })

  it('converts export DPI to PDF.js scale', () => {
    expect(dpiToScale(72)).toBe(1)
    expect(dpiToScale(150)).toBeCloseTo(150 / 72)
    expect(dpiToScale(300)).toBeCloseTo(300 / 72)
  })
})
