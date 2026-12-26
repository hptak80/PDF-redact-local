# PDF-redact-local

A 100% client-side web app for **true** PDF redaction. Open an invoice, contract, or bank statement in the browser, mark sensitive regions, and export a new PDF in which those regions are burned in. The original file never leaves the device.

**Live privacy rule:** there is no backend, no upload endpoint, and no analytics. Rendering, search, and export all run locally with [PDF.js](https://mozilla.github.io/pdf.js/) and [pdf-lib](https://pdf-lib.js.org/).

## Why true redaction matters

Many “redaction” tools only draw a black rectangle on top of the existing page. The original text layer stays in the file, so anyone can still:

- select or copy the hidden text
- extract it with `pdftotext` or another PDF parser
- remove the overlay object and recover the content

PDF-redact-local does not do that. On export it:

1. Renders every page to a high-DPI canvas with PDF.js
2. Paints solid black boxes into the bitmap
3. Builds a **fresh** PDF from those bitmaps with pdf-lib
4. Strips document metadata (title, author, subject, keywords, creator, producer)

The exported file is image-based. Redacted text cannot be selected, copied, or extracted. Remaining visible text is also rasterized, which is the tradeoff required to guarantee that no hidden text layer survives.

## Features

- Drag-and-drop or file picker for local PDFs
- Multi-page viewer with thumbnails, page counter, and zoom
- Draw, select, move, resize, and delete redaction boxes
- Undo / redo
- Search plus IBAN, email, and phone pattern assist, using PDF text coordinates
- Export quality choice: 150 / 200 / 300 DPI
- English and German UI, auto-detected from the browser language
- Honest privacy indicator: “100% local — your PDF never leaves your browser”

## Quickstart

```bash
npm install
npm run dev
```

Then open the local Vite URL, drop a PDF, draw redactions, and export.

```bash
npm test
npm run build
```

## Architecture

| Layer | Role |
| --- | --- |
| `src/lib/pdf.ts` | Load PDFs and render pages with PDF.js |
| `src/lib/coordinates.ts` | Map pointer, viewport, PDF, and normalized page coordinates |
| `src/lib/textSearch.ts` | Turn PDF.js text items into searchable boxes |
| `src/lib/patterns.ts` | IBAN, email, and phone detection |
| `src/lib/redaction.ts` | Rasterize pages, paint redactions, write a new PDF, strip metadata |
| `src/App.tsx` | Editor state: pages, tools, history, search, export |

Redaction boxes are stored in normalized page coordinates (0–1, origin top-left). That keeps drawing, zoom, thumbnails, search hits, and export mapping independent of the current viewer scale.

Pattern assist never silently destroys content. Matches become reviewable boxes that you can move, resize, or delete before export.

## Limitations

- Scanned PDFs without a text layer can still be redacted by drawing boxes, but search and pattern assist need extractable text.
- Password-protected PDFs are not supported yet.
- Export rasterizes pages, so the result is no longer a text-native PDF.
- Very large documents at 300 DPI use more memory because each page is rendered locally.

## License

MIT. See [LICENSE](LICENSE).
