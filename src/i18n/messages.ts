export type Locale = 'en' | 'de'

export type Messages = {
  appName: string
  tagline: string
  privacyBadge: string
  privacyDetail: string
  language: string
  openPdf: string
  dropTitle: string
  dropSubtitle: string
  dropHint: string
  invalidFile: string
  loadError: string
  passwordError: string
  toolDraw: string
  toolSelect: string
  undo: string
  redo: string
  delete: string
  zoomIn: string
  zoomOut: string
  zoomFit: string
  prevPage: string
  nextPage: string
  pageOf: string
  search: string
  searchPlaceholder: string
  searchAction: string
  searchEmpty: string
  searchNoText: string
  patternIban: string
  patternEmail: string
  patternPhone: string
  addAllMatches: string
  matchesFound: string
  matchFound: string
  noDocument: string
  redactionCount: string
  export: string
  exportTitle: string
  exportBody: string
  exportDpi: string
  exportConfirm: string
  exportCancel: string
  exporting: string
  exportDone: string
  exportError: string
  close: string
  thumbnails: string
  emptyPageHint: string
  trueRedactionNote: string
}

export const messages: Record<Locale, Messages> = {
  en: {
    appName: 'PDF-redact-local',
    tagline: 'True PDF redaction in your browser',
    privacyBadge: '100% local — your PDF never leaves your browser',
    privacyDetail:
      'Pages are rendered and rewritten on this device. Nothing is uploaded.',
    language: 'Language',
    openPdf: 'Open PDF',
    dropTitle: 'Drop a PDF here',
    dropSubtitle: 'or choose a file from this device',
    dropHint: 'Invoices, contracts, bank statements — processed only in this tab.',
    invalidFile: 'Please choose a PDF file.',
    loadError: 'This PDF could not be opened.',
    passwordError: 'Password-protected PDFs are not supported yet.',
    toolDraw: 'Draw',
    toolSelect: 'Select',
    undo: 'Undo',
    redo: 'Redo',
    delete: 'Delete',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    zoomFit: 'Fit width',
    prevPage: 'Previous page',
    nextPage: 'Next page',
    pageOf: 'Page {current} of {total}',
    search: 'Find & mark',
    searchPlaceholder: 'Search text in this PDF',
    searchAction: 'Search',
    searchEmpty: 'No matches found.',
    searchNoText:
      'This PDF has no extractable text. Draw redaction boxes manually.',
    patternIban: 'IBAN',
    patternEmail: 'Email',
    patternPhone: 'Phone',
    addAllMatches: 'Add all as redactions',
    matchFound: '1 match ready for review',
    matchesFound: '{count} matches ready for review',
    noDocument: 'Open a PDF to start redacting.',
    redactionCount: '{count} redaction boxes',
    export: 'Export redacted PDF',
    exportTitle: 'Burn redactions into a new PDF',
    exportBody:
      'Export rasterizes every page, paints solid black boxes, and writes a fresh PDF. Redacted text cannot be selected, copied, or extracted. Document metadata is stripped.',
    exportDpi: 'Export quality',
    exportConfirm: 'Download redacted PDF',
    exportCancel: 'Cancel',
    exporting: 'Burning redactions… page {current} of {total}',
    exportDone: 'Redacted PDF downloaded.',
    exportError: 'Export failed. Try a lower DPI or a smaller file.',
    close: 'Close',
    thumbnails: 'Pages',
    emptyPageHint: 'Drag to draw a black redaction box. Use Select to move or resize.',
    trueRedactionNote:
      'Black boxes are burned into the exported image. Overlay-only hiding is never used.',
  },
  de: {
    appName: 'PDF-redact-local',
    tagline: 'Echte PDF-Schwärzung im Browser',
    privacyBadge: '100% lokal — Ihre PDF verlässt den Browser nicht',
    privacyDetail:
      'Seiten werden auf diesem Gerät gerendert und neu geschrieben. Es wird nichts hochgeladen.',
    language: 'Sprache',
    openPdf: 'PDF öffnen',
    dropTitle: 'PDF hier ablegen',
    dropSubtitle: 'oder eine Datei von diesem Gerät wählen',
    dropHint:
      'Rechnungen, Verträge, Kontoauszüge — nur in diesem Tab verarbeitet.',
    invalidFile: 'Bitte eine PDF-Datei wählen.',
    loadError: 'Diese PDF konnte nicht geöffnet werden.',
    passwordError: 'Passwortgeschützte PDFs werden noch nicht unterstützt.',
    toolDraw: 'Zeichnen',
    toolSelect: 'Auswählen',
    undo: 'Rückgängig',
    redo: 'Wiederholen',
    delete: 'Löschen',
    zoomIn: 'Vergrößern',
    zoomOut: 'Verkleinern',
    zoomFit: 'Breite anpassen',
    prevPage: 'Vorherige Seite',
    nextPage: 'Nächste Seite',
    pageOf: 'Seite {current} von {total}',
    search: 'Suchen & markieren',
    searchPlaceholder: 'Text in dieser PDF suchen',
    searchAction: 'Suchen',
    searchEmpty: 'Keine Treffer gefunden.',
    searchNoText:
      'Diese PDF enthält keinen extrahierbaren Text. Zeichnen Sie Schwärzungen manuell.',
    patternIban: 'IBAN',
    patternEmail: 'E-Mail',
    patternPhone: 'Telefon',
    addAllMatches: 'Alle als Schwärzung übernehmen',
    matchFound: '1 Treffer zur Prüfung',
    matchesFound: '{count} Treffer zur Prüfung',
    noDocument: 'Öffnen Sie eine PDF, um zu schwärzen.',
    redactionCount: '{count} Schwärzungsflächen',
    export: 'Geschwärzte PDF exportieren',
    exportTitle: 'Schwärzungen in eine neue PDF einbrennen',
    exportBody:
      'Der Export rastert jede Seite, malt deckende schwarze Flächen und schreibt eine neue PDF. Geschwärzter Text kann nicht markiert, kopiert oder extrahiert werden. Dokument-Metadaten werden entfernt.',
    exportDpi: 'Exportqualität',
    exportConfirm: 'Geschwärzte PDF herunterladen',
    exportCancel: 'Abbrechen',
    exporting: 'Schwärzungen werden eingebrannt… Seite {current} von {total}',
    exportDone: 'Geschwärzte PDF wurde heruntergeladen.',
    exportError:
      'Export fehlgeschlagen. Versuchen Sie eine niedrigere DPI oder eine kleinere Datei.',
    close: 'Schließen',
    thumbnails: 'Seiten',
    emptyPageHint:
      'Ziehen Sie, um eine schwarze Schwärzung zu zeichnen. Mit Auswählen verschieben oder skalieren.',
    trueRedactionNote:
      'Schwarze Flächen werden in das exportierte Bild eingebrannt. Reines Überdecken wird nicht verwendet.',
  },
}

export function detectLocale(language = globalThis.navigator?.language ?? 'en'): Locale {
  return language.toLowerCase().startsWith('de') ? 'de' : 'en'
}

export function formatMessage(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    String(values[key] ?? ''),
  )
}
