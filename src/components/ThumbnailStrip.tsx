import { useEffect, useRef } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { renderPageToCanvas } from '../lib/pdf'
import { useI18n } from '../i18n/useI18n'

type ThumbnailStripProps = {
  pdf: PDFDocumentProxy
  pageIndex: number
  pageCount: number
  onSelect: (pageIndex: number) => void
}

export function ThumbnailStrip({
  pdf,
  pageIndex,
  pageCount,
  onSelect,
}: ThumbnailStripProps) {
  const { t } = useI18n()

  return (
    <aside className="thumbnails" aria-label={t.thumbnails}>
      {Array.from({ length: pageCount }, (_, index) => (
        <button
          key={index}
          type="button"
          className={`thumb ${index === pageIndex ? 'is-active' : ''}`}
          onClick={() => onSelect(index)}
        >
          <Thumbnail pdf={pdf} pageIndex={index} />
          <span>{index + 1}</span>
        </button>
      ))}
    </aside>
  )
}

function Thumbnail({
  pdf,
  pageIndex,
}: {
  pdf: PDFDocumentProxy
  pageIndex: number
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let cancelled = false
    const canvas = canvasRef.current
    if (!canvas) return
    const render = async () => {
      const page = await pdf.getPage(pageIndex + 1)
      if (cancelled) return
      const viewport = page.getViewport({ scale: 1 })
      const scale = 92 / viewport.width
      await renderPageToCanvas(page, canvas, scale)
    }
    void render()
    return () => {
      cancelled = true
    }
  }, [pdf, pageIndex])

  return <canvas ref={canvasRef} />
}
