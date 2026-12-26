import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { getDocument } from 'pdfjs-dist'
import { beforeAll, describe, expect, it } from 'vitest'
import { loadPdfDocument } from '../src/lib/pdf'
import {
  metadataLooksStripped,
  readPdfMetadata,
  redactPdf,
} from '../src/lib/redaction'
import { searchPageText } from '../src/lib/textSearch'
import { extractPageText } from '../src/lib/pdf'
import { createNodeCanvasAdapter, samplePixel } from './helpers/nodeCanvas'
import { configureNodePdfWorker } from './helpers/pdfjsNode'

const SECRET = 'SECRET-TOKEN-42'
const PUBLIC = 'Visible heading'

async function createFixturePdf(): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  pdf.setTitle('Confidential invoice')
  pdf.setAuthor('Jane Doe')
  pdf.setSubject('Bank statement')
  pdf.setKeywords(['secret', 'iban'])
  pdf.setCreator('FixtureWriter')
  pdf.setProducer('FixtureProducer')

  const page = pdf.addPage([400, 300])
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  page.drawText(PUBLIC, { x: 40, y: 240, size: 18, font, color: rgb(0, 0, 0) })
  page.drawText(SECRET, { x: 40, y: 140, size: 18, font, color: rgb(0, 0, 0) })
  return pdf.save()
}

describe('true PDF redaction', () => {
  let workerSrc = ''

  beforeAll(() => {
    workerSrc = configureNodePdfWorker()
  })

  it('burns redactions into a fresh PDF and strips metadata', async () => {
    const source = await createFixturePdf()
    const originalMeta = await readPdfMetadata(source)
    expect(originalMeta.title).toBe('Confidential invoice')
    expect(originalMeta.author).toBe('Jane Doe')

    const loaded = await loadPdfDocument(source, workerSrc)
    const page = await loaded.getPage(1)
    const pageText = await extractPageText(page, 0)
    expect(pageText.items.some((item) => item.str.includes(SECRET))).toBe(true)

    const viewport = page.getViewport({ scale: 1 })
    const matches = searchPageText(pageText, viewport, SECRET)
    expect(matches.length).toBeGreaterThan(0)
    const target = matches[0]
    if (!target) {
      throw new Error('Expected a text match for the secret string')
    }

    const adapter = createNodeCanvasAdapter()
    const redacted = await redactPdf(
      source,
      [{ id: 'r1', pageIndex: 0, rect: target.rect }],
      {
        dpi: 150,
        stripMetadata: true,
        workerSrc,
        canvasAdapter: adapter,
      },
    )
    await loaded.cleanup()

    const exportedMeta = await readPdfMetadata(redacted)
    expect(metadataLooksStripped(exportedMeta)).toBe(true)

    const exported = await loadPdfDocument(redacted, workerSrc)
    const exportedPage = await exported.getPage(1)
    const exportedText = await exportedPage.getTextContent()
    const extracted = exportedText.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
    expect(extracted).not.toContain(SECRET)
    expect(extracted).not.toContain(PUBLIC)
    expect(extracted.trim()).toBe('')

    const scale = 150 / 72
    const renderViewport = exportedPage.getViewport({ scale })
    const canvas = adapter.createCanvas(
      Math.floor(renderViewport.width),
      Math.floor(renderViewport.height),
    )
    const context = canvas.getContext('2d', { alpha: false })
    if (!context) throw new Error('missing context')
    await exportedPage.render({
      canvas: canvas as unknown as HTMLCanvasElement,
      viewport: renderViewport,
    }).promise

    const redactedX = (target.rect.x + target.rect.width / 2) * canvas.width
    const redactedY = (target.rect.y + target.rect.height / 2) * canvas.height
    const [r, g, b] = samplePixel(canvas, redactedX, redactedY)
    expect(r).toBeLessThan(20)
    expect(g).toBeLessThan(20)
    expect(b).toBeLessThan(20)

    const publicMatches = searchPageText(pageText, viewport, PUBLIC)
    const publicBox = publicMatches[0]
    if (!publicBox) throw new Error('Expected public heading match')
    const publicX = (publicBox.rect.x + publicBox.rect.width / 2) * canvas.width
    const publicY = (publicBox.rect.y + publicBox.rect.height / 2) * canvas.height
    const sample = samplePixel(canvas, publicX, publicY)
    const isBlack = sample[0] < 20 && sample[1] < 20 && sample[2] < 20
    expect(isBlack).toBe(false)

    await exported.cleanup()
  })

  it('does not keep a hidden text layer that pdf.js can read', async () => {
    const source = await createFixturePdf()
    const adapter = createNodeCanvasAdapter()
    const redacted = await redactPdf(source, [], {
      dpi: 150,
      stripMetadata: true,
      workerSrc,
      canvasAdapter: adapter,
    })

    const loadingTask = getDocument({ data: redacted.slice() })
    const pdf = await loadingTask.promise
    const page = await pdf.getPage(1)
    const content = await page.getTextContent()
    const text = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join('')
    expect(text).toBe('')
    await pdf.cleanup()
  })
})
