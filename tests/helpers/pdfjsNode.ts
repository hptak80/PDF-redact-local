import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { configurePdfWorker } from '../../src/lib/pdf'

const require = createRequire(import.meta.url)

export function configureNodePdfWorker(): string {
  const workerPath = require.resolve('pdfjs-dist/legacy/build/pdf.worker.min.mjs')
  const workerSrc = pathToFileURL(workerPath).href
  configurePdfWorker(workerSrc)
  return workerSrc
}
