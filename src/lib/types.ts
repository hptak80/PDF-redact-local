export type Point = {
  x: number
  y: number
}

export type Size = {
  width: number
  height: number
}

export type Rect = {
  x: number
  y: number
  width: number
  height: number
}

/** Rectangle stored in normalized page coordinates (0–1), origin top-left. */
export type NormalizedRect = Rect

export type Redaction = {
  id: string
  pageIndex: number
  rect: NormalizedRect
}

export type ExportDpi = 150 | 200 | 300

export type PatternKind = 'iban' | 'email' | 'phone'

export type TextMatch = {
  pageIndex: number
  text: string
  rect: NormalizedRect
  kind?: PatternKind | 'search'
}

export type PdfTextItem = {
  str: string
  transform: number[]
  width: number
  height: number
  hasEOL: boolean
}

export type PageTextIndex = {
  pageIndex: number
  items: PdfTextItem[]
  viewportWidth: number
  viewportHeight: number
}

export const EXPORT_DPI_OPTIONS: readonly ExportDpi[] = [150, 200, 300]
export const DEFAULT_EXPORT_DPI: ExportDpi = 200
export const MIN_REDACTION_SIZE = 0.004
export const REDACTION_PADDING = 0.004
