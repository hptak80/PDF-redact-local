import { isPdfFile } from './pdf'

export function fileErrorMessage(
  file: File,
  invalidFile: string,
): string | null {
  return isPdfFile(file) ? null : invalidFile
}
