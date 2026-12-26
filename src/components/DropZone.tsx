import { useRef, useState, type DragEvent } from 'react'
import { useI18n } from '../i18n/useI18n'

type DropZoneProps = {
  onFile: (file: File) => void
  error: string | null
}

export function DropZone({ onFile, error }: DropZoneProps) {
  const { t } = useI18n()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    onFile(file)
  }

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    handleFiles(event.dataTransfer.files)
  }

  return (
    <div
      className={`dropzone ${dragging ? 'is-dragging' : ''}`}
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <div className="dropzone-card">
        <p className="eyebrow">{t.privacyBadge}</p>
        <h1>{t.dropTitle}</h1>
        <p>{t.dropSubtitle}</p>
        <p className="muted">{t.dropHint}</p>
        <button
          type="button"
          className="primary"
          onClick={() => inputRef.current?.click()}
        >
          {t.openPdf}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          hidden
          onChange={(event) => {
            handleFiles(event.target.files)
            event.target.value = ''
          }}
        />
        {error ? <p className="error">{error}</p> : null}
      </div>
    </div>
  )
}
