import { createCanvas, type Canvas } from '@napi-rs/canvas'
import type { CanvasAdapter, RasterCanvas } from '../../src/lib/canvas'

export function createNodeCanvasAdapter(): CanvasAdapter {
  return {
    createCanvas(width, height) {
      return createCanvas(width, height) as unknown as RasterCanvas
    },
    async encodePng(canvas) {
      const nodeCanvas = canvas as unknown as Canvas
      return new Uint8Array(nodeCanvas.toBuffer('image/png'))
    },
  }
}

export function samplePixel(
  canvas: RasterCanvas,
  x: number,
  y: number,
): [number, number, number, number] {
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Canvas 2D context is unavailable')
  }
  const pixel = context.getImageData(Math.floor(x), Math.floor(y), 1, 1).data
  return [pixel[0] ?? 0, pixel[1] ?? 0, pixel[2] ?? 0, pixel[3] ?? 0]
}
