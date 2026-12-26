import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { DropZone } from './components/DropZone'
import { ExportDialog } from './components/ExportDialog'
import { PageCanvas } from './components/PageCanvas'
import { SearchPanel } from './components/SearchPanel'
import { ThumbnailStrip } from './components/ThumbnailStrip'
import { useI18n } from './i18n/useI18n'
import { createBrowserCanvasAdapter } from './lib/canvas'
import { downloadBytes, redactedFilename } from './lib/download'
import {
  canRedo,
  canUndo,
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
  type HistoryState,
} from './lib/history'
import { fileErrorMessage } from './lib/file'
import { createId } from './lib/ids'
import {
  configurePdfWorker,
  extractPageText,
  loadPdfDocument,
} from './lib/pdf'
import { redactLoadedPdf } from './lib/redaction'
import { searchPagePattern, searchPageText } from './lib/textSearch'
import type {
  ExportDpi,
  PageTextIndex,
  PatternKind,
  Redaction,
  TextMatch,
} from './lib/types'
import { DEFAULT_EXPORT_DPI } from './lib/types'

configurePdfWorker(pdfWorkerUrl)

type Tool = 'draw' | 'select'

export default function App() {
  const { t, tf, locale, setLocale } = useI18n()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null)
  const [pageIndex, setPageIndex] = useState(0)
  const [scale, setScale] = useState(1.15)
  const [tool, setTool] = useState<Tool>('draw')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryState<Redaction[]>>(
    createHistory([]),
  )
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [pageTexts, setPageTexts] = useState<PageTextIndex[]>([])
  const [matches, setMatches] = useState<TextMatch[]>([])
  const [searchBusy, setSearchBusy] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [exportDpi, setExportDpi] = useState<ExportDpi>(DEFAULT_EXPORT_DPI)
  const [exportBusy, setExportBusy] = useState(false)
  const [exportProgress, setExportProgress] = useState<string | null>(null)
  const viewerRef = useRef<HTMLDivElement>(null)

  const redactions = history.present
  const pageCount = pdf?.numPages ?? 0
  const hasText = pageTexts.some((page) =>
    page.items.some((item) => item.str.trim().length > 0),
  )

  const openFile = useCallback(
    async (file: File) => {
      const invalid = fileErrorMessage(file, t.invalidFile)
      if (invalid) {
        setError(invalid)
        return
      }
      setError(null)
      setStatus(null)
      try {
        const bytes = new Uint8Array(await file.arrayBuffer())
        const document = await loadPdfDocument(bytes, pdfWorkerUrl)
        if (pdf) await pdf.cleanup()
        setPdf(document)
        setFileName(file.name)
        setPageIndex(0)
        setSelectedId(null)
        setHistory(createHistory([]))
        setMatches([])
        const texts: PageTextIndex[] = []
        for (let index = 0; index < document.numPages; index += 1) {
          const page = await document.getPage(index + 1)
          texts.push(await extractPageText(page, index))
        }
        setPageTexts(texts)
      } catch (cause) {
        const message =
          cause instanceof Error && /password/i.test(cause.message)
            ? t.passwordError
            : t.loadError
        setError(message)
      }
    },
    [pdf, t.invalidFile, t.loadError, t.passwordError],
  )

  const commitRedactions = (next: Redaction[]) => {
    setHistory((current) => pushHistory(current, next))
  }

  const deleteSelected = useCallback(() => {
    if (!selectedId) return
    setHistory((current) =>
      pushHistory(
        current,
        current.present.filter((item) => item.id !== selectedId),
      ),
    )
    setSelectedId(null)
  }, [selectedId])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return
      const meta = event.metaKey || event.ctrlKey
      if (meta && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        setHistory((current) =>
          event.shiftKey ? redoHistory(current) : undoHistory(current),
        )
        return
      }
      if (meta && event.key.toLowerCase() === 'y') {
        event.preventDefault()
        setHistory((current) => redoHistory(current))
        return
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault()
        deleteSelected()
      }
      if (event.key === 'Escape') setSelectedId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [deleteSelected])

  const runSearch = async (query: string) => {
    if (!pdf) return
    setSearchBusy(true)
    try {
      const found: TextMatch[] = []
      for (const pageText of pageTexts) {
        const page = await pdf.getPage(pageText.pageIndex + 1)
        const viewport = page.getViewport({ scale: 1 })
        found.push(...searchPageText(pageText, viewport, query))
      }
      setMatches(found)
    } finally {
      setSearchBusy(false)
    }
  }

  const runPattern = async (kind: PatternKind) => {
    if (!pdf) return
    setSearchBusy(true)
    try {
      const found: TextMatch[] = []
      for (const pageText of pageTexts) {
        const page = await pdf.getPage(pageText.pageIndex + 1)
        const viewport = page.getViewport({ scale: 1 })
        found.push(...searchPagePattern(pageText, viewport, kind))
      }
      setMatches(found)
    } finally {
      setSearchBusy(false)
    }
  }

  const addMatches = () => {
    if (matches.length === 0) return
    const next = [
      ...redactions,
      ...matches.map((match) => ({
        id: createId(),
        pageIndex: match.pageIndex,
        rect: match.rect,
      })),
    ]
    commitRedactions(next)
    setMatches([])
    setTool('select')
  }

  const fitWidth = () => {
    const viewer = viewerRef.current
    if (!viewer || !pdf) return
    void pdf.getPage(pageIndex + 1).then((page) => {
      const viewport = page.getViewport({ scale: 1 })
      const next = Math.max(0.5, (viewer.clientWidth - 48) / viewport.width)
      setScale(Number(next.toFixed(2)))
    })
  }

  const exportPdf = async () => {
    if (!pdf || !fileName) return
    setExportBusy(true)
    setExportProgress(tf(t.exporting, { current: 1, total: pdf.numPages }))
    try {
      const bytes = await redactLoadedPdf(pdf, redactions, {
        dpi: exportDpi,
        stripMetadata: true,
        canvasAdapter: createBrowserCanvasAdapter(),
        onProgress: (index, total) => {
          setExportProgress(
            tf(t.exporting, { current: index + 1, total }),
          )
        },
      })
      downloadBytes(bytes, redactedFilename(fileName))
      setStatus(t.exportDone)
      setExportOpen(false)
    } catch {
      setError(t.exportError)
    } finally {
      setExportBusy(false)
      setExportProgress(null)
    }
  }

  const pageLabel = useMemo(
    () =>
      pdf
        ? tf(t.pageOf, { current: pageIndex + 1, total: pageCount })
        : t.noDocument,
    [pageCount, pageIndex, pdf, t.noDocument, t.pageOf, tf],
  )

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <strong>{t.appName}</strong>
          <span>{t.tagline}</span>
        </div>
        <p className="privacy-badge" title={t.privacyDetail}>
          {t.privacyBadge}
        </p>
        <label className="locale-switch">
          <span>{t.language}</span>
          <select
            value={locale}
            onChange={(event) => setLocale(event.target.value as 'en' | 'de')}
          >
            <option value="en">English</option>
            <option value="de">Deutsch</option>
          </select>
        </label>
      </header>

      {!pdf ? (
        <DropZone onFile={(file) => void openFile(file)} error={error} />
      ) : (
        <>
          <div className="toolbar">
            <button type="button" onClick={() => fileInputRef.current?.click()}>
              {t.openPdf}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void openFile(file)
                event.target.value = ''
              }}
            />
            <div className="tool-group">
              <button
                type="button"
                className={tool === 'draw' ? 'is-active' : ''}
                onClick={() => setTool('draw')}
              >
                {t.toolDraw}
              </button>
              <button
                type="button"
                className={tool === 'select' ? 'is-active' : ''}
                onClick={() => setTool('select')}
              >
                {t.toolSelect}
              </button>
            </div>
            <button
              type="button"
              disabled={!canUndo(history)}
              onClick={() => setHistory((current) => undoHistory(current))}
            >
              {t.undo}
            </button>
            <button
              type="button"
              disabled={!canRedo(history)}
              onClick={() => setHistory((current) => redoHistory(current))}
            >
              {t.redo}
            </button>
            <button type="button" disabled={!selectedId} onClick={deleteSelected}>
              {t.delete}
            </button>
            <div className="tool-group">
              <button type="button" onClick={() => setScale((value) => Math.max(0.5, value - 0.15))}>
                {t.zoomOut}
              </button>
              <button type="button" onClick={fitWidth}>
                {t.zoomFit}
              </button>
              <button type="button" onClick={() => setScale((value) => Math.min(3, value + 0.15))}>
                {t.zoomIn}
              </button>
            </div>
            <div className="tool-group">
              <button
                type="button"
                disabled={pageIndex === 0}
                onClick={() => setPageIndex((value) => Math.max(0, value - 1))}
              >
                {t.prevPage}
              </button>
              <span className="page-counter">{pageLabel}</span>
              <button
                type="button"
                disabled={pageIndex >= pageCount - 1}
                onClick={() =>
                  setPageIndex((value) => Math.min(pageCount - 1, value + 1))
                }
              >
                {t.nextPage}
              </button>
            </div>
            <button
              type="button"
              className="primary"
              onClick={() => setExportOpen(true)}
            >
              {t.export}
            </button>
          </div>

          <div className="workspace">
            <ThumbnailStrip
              pdf={pdf}
              pageIndex={pageIndex}
              pageCount={pageCount}
              onSelect={setPageIndex}
            />
            <main className="viewer" ref={viewerRef}>
              <p className="viewer-hint">{t.emptyPageHint}</p>
              <PageCanvas
                pdf={pdf}
                pageIndex={pageIndex}
                scale={scale}
                tool={tool}
                redactions={redactions}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onCommit={commitRedactions}
                createId={createId}
              />
            </main>
            <SearchPanel
              hasText={hasText}
              matches={matches}
              busy={searchBusy}
              onSearch={(query) => void runSearch(query)}
              onPattern={(kind) => void runPattern(kind)}
              onAddAll={addMatches}
              onJump={(match) => setPageIndex(match.pageIndex)}
            />
          </div>
          <footer className="statusbar">
            <span>{fileName}</span>
            <span>{tf(t.redactionCount, { count: redactions.length })}</span>
            <span>{t.trueRedactionNote}</span>
            {status ? <span>{status}</span> : null}
            {error ? <span className="error">{error}</span> : null}
          </footer>
        </>
      )}

      {exportOpen ? (
        <ExportDialog
          dpi={exportDpi}
          busy={exportBusy}
          progress={exportProgress}
          onDpiChange={setExportDpi}
          onConfirm={() => void exportPdf()}
          onClose={() => {
            if (!exportBusy) setExportOpen(false)
          }}
        />
      ) : null}
    </div>
  )
}
