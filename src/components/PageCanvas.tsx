import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import {
  clampRectToUnit,
  clientPointToNormalized,
  isUsableRect,
  moveNormalizedRect,
  normalizeRect,
  pointInRect,
  resizeNormalizedRect,
  type ResizeHandle,
} from '../lib/coordinates'
import { renderPageToCanvas } from '../lib/pdf'
import type { NormalizedRect, Point, Redaction } from '../lib/types'

type Tool = 'draw' | 'select'

type PageCanvasProps = {
  pdf: PDFDocumentProxy
  pageIndex: number
  scale: number
  tool: Tool
  redactions: Redaction[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onCommit: (redactions: Redaction[]) => void
  createId: () => string
}

const HANDLES: ResizeHandle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']

type DragState =
  | { mode: 'draw'; start: Point; current: Point }
  | { mode: 'move'; id: string; start: Point; origin: NormalizedRect }
  | {
      mode: 'resize'
      id: string
      handle: ResizeHandle
      origin: NormalizedRect
    }

export function PageCanvas({
  pdf,
  pageIndex,
  scale,
  tool,
  redactions,
  selectedId,
  onSelect,
  onCommit,
  createId,
}: PageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState | null>(null)
  const liveRef = useRef<Redaction[] | null>(null)
  const [draft, setDraft] = useState<NormalizedRect | null>(null)
  const [liveRedactions, setLiveRedactions] = useState<Redaction[] | null>(null)
  const pageRedactions = (liveRedactions ?? redactions).filter(
    (item) => item.pageIndex === pageIndex,
  )

  useEffect(() => {
    let cancelled = false
    const canvas = canvasRef.current
    if (!canvas) return

    const render = async () => {
      const page = await pdf.getPage(pageIndex + 1)
      if (cancelled) return
      await renderPageToCanvas(page, canvas, scale)
    }

    void render()
    return () => {
      cancelled = true
    }
  }, [pdf, pageIndex, scale])

  const toPoint = (event: ReactPointerEvent): Point | null => {
    const box = stageRef.current?.getBoundingClientRect()
    if (!box) return null
    return clientPointToNormalized(event.clientX, event.clientY, box)
  }

  const hitRedaction = (point: Point): Redaction | undefined => {
    for (let index = pageRedactions.length - 1; index >= 0; index -= 1) {
      const item = pageRedactions[index]
      if (item && pointInRect(point, item.rect)) return item
    }
    return undefined
  }

  const setLive = (next: Redaction[]) => {
    liveRef.current = next
    setLiveRedactions(next)
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const point = toPoint(event)
    if (!point) return
    event.currentTarget.setPointerCapture(event.pointerId)

    const handleTarget = (event.target as HTMLElement).dataset.handle as
      | ResizeHandle
      | undefined
    const selected = redactions.find((item) => item.id === selectedId)
    if (tool === 'select' && selected && handleTarget) {
      dragRef.current = {
        mode: 'resize',
        id: selected.id,
        handle: handleTarget,
        origin: selected.rect,
      }
      return
    }

    if (tool === 'draw') {
      onSelect(null)
      dragRef.current = { mode: 'draw', start: point, current: point }
      setDraft({ x: point.x, y: point.y, width: 0, height: 0 })
      return
    }

    const hit = hitRedaction(point)
    if (hit) {
      onSelect(hit.id)
      dragRef.current = {
        mode: 'move',
        id: hit.id,
        start: point,
        origin: hit.rect,
      }
    } else {
      onSelect(null)
    }
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    const point = toPoint(event)
    if (!drag || !point) return

    if (drag.mode === 'draw') {
      drag.current = point
      setDraft(
        clampRectToUnit(
          normalizeRect({
            x: drag.start.x,
            y: drag.start.y,
            width: point.x - drag.start.x,
            height: point.y - drag.start.y,
          }),
        ),
      )
      return
    }

    const source = liveRef.current ?? redactions
    if (drag.mode === 'move') {
      const dx = point.x - drag.start.x
      const dy = point.y - drag.start.y
      setLive(
        source.map((item) =>
          item.id === drag.id
            ? { ...item, rect: moveNormalizedRect(drag.origin, dx, dy) }
            : item,
        ),
      )
      return
    }

    setLive(
      source.map((item) =>
        item.id === drag.id
          ? {
              ...item,
              rect: resizeNormalizedRect(drag.origin, drag.handle, point),
            }
          : item,
      ),
    )
  }

  const finishDrag = () => {
    const drag = dragRef.current
    dragRef.current = null
    if (!drag) return

    if (drag.mode === 'draw') {
      const rect = clampRectToUnit(
        normalizeRect({
          x: drag.start.x,
          y: drag.start.y,
          width: drag.current.x - drag.start.x,
          height: drag.current.y - drag.start.y,
        }),
      )
      setDraft(null)
      if (isUsableRect(rect)) {
        onCommit([...redactions, { id: createId(), pageIndex, rect }])
      }
      return
    }

    if (liveRef.current) {
      onCommit(liveRef.current)
      liveRef.current = null
      setLiveRedactions(null)
    }
  }

  return (
    <div
      ref={stageRef}
      className={`page-stage tool-${tool}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
    >
      <canvas ref={canvasRef} className="page-canvas" />
      <div className="redaction-layer">
        {pageRedactions.map((item) => (
          <div
            key={item.id}
            className={`redaction-box ${item.id === selectedId ? 'is-selected' : ''}`}
            style={{
              left: `${item.rect.x * 100}%`,
              top: `${item.rect.y * 100}%`,
              width: `${item.rect.width * 100}%`,
              height: `${item.rect.height * 100}%`,
            }}
          >
            {item.id === selectedId && tool === 'select'
              ? HANDLES.map((handle) => (
                  <span
                    key={handle}
                    className={`handle handle-${handle}`}
                    data-handle={handle}
                  />
                ))
              : null}
          </div>
        ))}
        {draft ? (
          <div
            className="redaction-box is-draft"
            style={{
              left: `${draft.x * 100}%`,
              top: `${draft.y * 100}%`,
              width: `${draft.width * 100}%`,
              height: `${draft.height * 100}%`,
            }}
          />
        ) : null}
      </div>
    </div>
  )
}
