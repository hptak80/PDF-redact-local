export type RasterCanvas = {
  width: number
  height: number
  getContext(
    contextId: '2d',
    options?: { alpha?: boolean },
  ): CanvasRenderingContext2D | null
}

export type CanvasAdapter = {
  createCanvas: (width: number, height: number) => RasterCanvas
  encodePng: (canvas: RasterCanvas) => Promise<Uint8Array>
}

export function createBrowserCanvasAdapter(): CanvasAdapter {
  return {
    createCanvas(width, height) {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      return canvas
    },
    async encodePng(canvas) {
      const htmlCanvas = canvas as HTMLCanvasElement
      const blob = await new Promise<Blob>((resolve, reject) => {
        htmlCanvas.toBlob((value) => {
          if (value) resolve(value)
          else reject(new Error('Failed to encode PNG'))
        }, 'image/png')
      })
      return new Uint8Array(await blob.arrayBuffer())
    },
  }
}
