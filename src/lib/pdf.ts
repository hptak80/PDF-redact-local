import './polyfills'
import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentProxy,
  type PDFPageProxy,
} from 'pdfjs-dist'
import type { PageTextIndex, PdfTextItem } from './types'

export function configurePdfWorker(workerSrc: string): void {
  GlobalWorkerOptions.workerSrc = workerSrc
}

export async function loadPdfDocument(
  data: Uint8Array,
  workerSrc?: string,
): Promise<PDFDocumentProxy> {
  if (workerSrc) {
    configurePdfWorker(workerSrc)
  }
  const loadingTask = getDocument({
    data: data.slice(),
    useSystemFonts: true,
    disableAutoFetch: true,
    disableStream: true,
  })
  return loadingTask.promise
}

export async function extractPageText(
  page: PDFPageProxy,
  pageIndex: number,
): Promise<PageTextIndex> {
  const viewport = page.getViewport({ scale: 1 })
  const content = await page.getTextContent()
  const items: PdfTextItem[] = []

  for (const item of content.items) {
    if (!('str' in item)) continue
    items.push({
      str: item.str,
      transform: item.transform.map((value) => Number(value)),
      width: item.width,
      height: item.height,
      hasEOL: item.hasEOL,
    })
  }

  return {
    pageIndex,
    items,
    viewportWidth: viewport.width,
    viewportHeight: viewport.height,
  }
}

export async function renderPageToCanvas(
  page: PDFPageProxy,
  canvas: HTMLCanvasElement,
  scale: number,
): Promise<void> {
  const viewport = page.getViewport({ scale })
  canvas.width = Math.max(1, Math.floor(viewport.width))
  canvas.height = Math.max(1, Math.floor(viewport.height))
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) {
    throw new Error('Canvas 2D context is unavailable')
  }
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  await page.render({
    canvas,
    viewport,
  }).promise
}

export function isPdfFile(file: File): boolean {
  return (
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf')
  )
}
