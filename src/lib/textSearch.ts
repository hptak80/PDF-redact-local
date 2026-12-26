import { expandNormalizedRect, pdfRectToNormalized, unionNormalizedRects } from './coordinates'
import { findPattern, findSearchMatches, type PatternMatch } from './patterns'
import type {
  NormalizedRect,
  PageTextIndex,
  PatternKind,
  PdfTextItem,
  TextMatch,
} from './types'
import { REDACTION_PADDING } from './types'

type ViewportLike = {
  width: number
  height: number
  convertToViewportPoint: (x: number, y: number) => number[]
}

type IndexedChar = {
  itemIndex: number
  charIndex: number
}

export function itemPdfRect(item: PdfTextItem): {
  xMin: number
  yMin: number
  xMax: number
  yMax: number
} {
  const transform = item.transform
  const x = transform[4] ?? 0
  const y = transform[5] ?? 0
  const height = item.height || Math.hypot(transform[2] ?? 0, transform[3] ?? 0)
  const width = item.width
  return {
    xMin: x,
    yMin: y,
    xMax: x + width,
    yMax: y + height,
  }
}

export function itemToNormalizedRect(
  item: PdfTextItem,
  viewport: ViewportLike,
): NormalizedRect {
  return pdfRectToNormalized(itemPdfRect(item), viewport)
}

export function buildPageText(items: PdfTextItem[]): {
  text: string
  index: IndexedChar[]
} {
  let text = ''
  const index: IndexedChar[] = []

  items.forEach((item, itemIndex) => {
    if (itemIndex > 0) {
      const previous = items[itemIndex - 1]
      const needsSpace =
        previous !== undefined &&
        !previous.hasEOL &&
        !previous.str.endsWith(' ') &&
        !item.str.startsWith(' ')
      if (previous?.hasEOL) {
        text += '\n'
        index.push({ itemIndex: itemIndex - 1, charIndex: previous.str.length })
      } else if (needsSpace) {
        text += ' '
        index.push({ itemIndex, charIndex: 0 })
      }
    }

    for (let charIndex = 0; charIndex < item.str.length; charIndex += 1) {
      text += item.str[charIndex]
      index.push({ itemIndex, charIndex })
    }
  })

  return { text, index }
}

export function matchToRects(
  match: PatternMatch,
  items: PdfTextItem[],
  charIndex: IndexedChar[],
  viewport: ViewportLike,
): NormalizedRect[] {
  const rects: NormalizedRect[] = []
  let currentItem = -1
  let startChar = 0
  let endChar = 0

  const flush = () => {
    if (currentItem < 0) return
    const item = items[currentItem]
    if (!item || item.str.length === 0) return
    const full = itemToNormalizedRect(item, viewport)
    const startRatio = startChar / item.str.length
    const endRatio = Math.max(startRatio, endChar / item.str.length)
    rects.push({
      x: full.x + full.width * startRatio,
      y: full.y,
      width: Math.max(full.width * (endRatio - startRatio), 0.002),
      height: full.height,
    })
  }

  for (let offset = match.start; offset < match.end; offset += 1) {
    const mapped = charIndex[offset]
    if (!mapped) continue
    if (mapped.itemIndex !== currentItem) {
      flush()
      currentItem = mapped.itemIndex
      startChar = mapped.charIndex
      endChar = mapped.charIndex + 1
    } else {
      endChar = mapped.charIndex + 1
    }
  }
  flush()
  return rects
}

export function searchPageText(
  page: PageTextIndex,
  viewport: ViewportLike,
  query: string,
): TextMatch[] {
  const { text, index } = buildPageText(page.items)
  return findSearchMatches(text, query).flatMap((match) =>
    toTextMatches(page.pageIndex, match, page.items, index, viewport, 'search'),
  )
}

export function searchPagePattern(
  page: PageTextIndex,
  viewport: ViewportLike,
  kind: PatternKind,
): TextMatch[] {
  const { text, index } = buildPageText(page.items)
  return findPattern(text, kind).flatMap((match) =>
    toTextMatches(page.pageIndex, match, page.items, index, viewport, kind),
  )
}

function toTextMatches(
  pageIndex: number,
  match: PatternMatch,
  items: PdfTextItem[],
  index: IndexedChar[],
  viewport: ViewportLike,
  kind: TextMatch['kind'],
): TextMatch[] {
  const parts = matchToRects(match, items, index, viewport)
  const united = unionNormalizedRects(parts)
  if (!united) return []
  return [
    {
      pageIndex,
      text: match.value,
      rect: expandNormalizedRect(united, REDACTION_PADDING),
      kind,
    },
  ]
}
