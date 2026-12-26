import { PDFDocument } from 'pdf-lib'
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'
import type { CanvasAdapter, RasterCanvas } from './canvas'
import { dpiToScale, normalizedRectToPixels } from './coordinates'
import { loadPdfDocument } from './pdf'
import type { ExportDpi, Redaction } from './types'

export type RedactPdfOptions = {
  dpi: ExportDpi
  stripMetadata?: boolean
  workerSrc?: string
  canvasAdapter: CanvasAdapter
  onProgress?: (pageIndex: number, pageCount: number) => void
}

export type PdfMetadataSnapshot = {
  title: string
  author: string
  subject: string
  keywords: string
  creator: string
  producer: string
}

const EMPTY_METADATA: PdfMetadataSnapshot = {
  title: '',
  author: '',
  subject: '',
  keywords: '',
  creator: '',
  producer: '',
}

export function paintRedactions(
  canvas: RasterCanvas,
  redactions: Redaction[],
  pageIndex: number,
): void {
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) {
    throw new Error('Canvas 2D context is unavailable')
  }
  context.fillStyle = '#000000'
  for (const redaction of redactions) {
    if (redaction.pageIndex !== pageIndex) continue
    const pixels = normalizedRectToPixels(redaction.rect, {
      width: canvas.width,
      height: canvas.height,
    })
    context.fillRect(
      Math.floor(pixels.x),
      Math.floor(pixels.y),
      Math.ceil(pixels.width),
      Math.ceil(pixels.height),
    )
  }
}

export async function renderRedactedPage(
  page: PDFPageProxy,
  pageIndex: number,
  redactions: Redaction[],
  dpi: ExportDpi,
  canvasAdapter: CanvasAdapter,
): Promise<{ canvas: RasterCanvas; png: Uint8Array; width: number; height: number }> {
  const scale = dpiToScale(dpi)
  const viewport = page.getViewport({ scale })
  const canvas = canvasAdapter.createCanvas(
    Math.max(1, Math.floor(viewport.width)),
    Math.max(1, Math.floor(viewport.height)),
  )
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) {
    throw new Error('Canvas 2D context is unavailable')
  }
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)

  await page.render({
    canvas: canvas as HTMLCanvasElement,
    viewport,
  }).promise

  paintRedactions(canvas, redactions, pageIndex)
  const png = await canvasAdapter.encodePng(canvas)
  const baseViewport = page.getViewport({ scale: 1 })
  return {
    canvas,
    png,
    width: baseViewport.width,
    height: baseViewport.height,
  }
}

export function applyStrippedMetadata(pdf: PDFDocument): void {
  pdf.setTitle('')
  pdf.setAuthor('')
  pdf.setSubject('')
  pdf.setKeywords([])
  pdf.setCreator('')
  pdf.setProducer('')
}

export async function readPdfMetadata(bytes: Uint8Array): Promise<PdfMetadataSnapshot> {
  const pdf = await PDFDocument.load(bytes, { updateMetadata: false })
  return {
    title: pdf.getTitle() ?? '',
    author: pdf.getAuthor() ?? '',
    subject: pdf.getSubject() ?? '',
    keywords: pdf.getKeywords() ?? '',
    creator: pdf.getCreator() ?? '',
    producer: pdf.getProducer() ?? '',
  }
}

export async function redactPdf(
  sourceBytes: Uint8Array,
  redactions: Redaction[],
  options: RedactPdfOptions,
): Promise<Uint8Array> {
  const source = await loadPdfDocument(sourceBytes, options.workerSrc)
  try {
    return await redactLoadedPdf(source, redactions, options)
  } finally {
    await source.cleanup()
  }
}

export async function redactLoadedPdf(
  source: PDFDocumentProxy,
  redactions: Redaction[],
  options: RedactPdfOptions,
): Promise<Uint8Array> {
  const output = await PDFDocument.create()
  const pageCount = source.numPages

  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    const pageIndex = pageNumber - 1
    options.onProgress?.(pageIndex, pageCount)
    const page = await source.getPage(pageNumber)
    const rendered = await renderRedactedPage(
      page,
      pageIndex,
      redactions,
      options.dpi,
      options.canvasAdapter,
    )
    const image = await output.embedPng(rendered.png)
    const pdfPage = output.addPage([rendered.width, rendered.height])
    pdfPage.drawImage(image, {
      x: 0,
      y: 0,
      width: rendered.width,
      height: rendered.height,
    })
  }

  if (options.stripMetadata !== false) {
    applyStrippedMetadata(output)
  }

  return output.save({ useObjectStreams: false })
}

export function emptyMetadata(): PdfMetadataSnapshot {
  return { ...EMPTY_METADATA }
}

export function metadataLooksStripped(metadata: PdfMetadataSnapshot): boolean {
  return (
    metadata.title === '' &&
    metadata.author === '' &&
    metadata.subject === '' &&
    metadata.keywords === '' &&
    metadata.creator === '' &&
    metadata.producer === ''
  )
}
