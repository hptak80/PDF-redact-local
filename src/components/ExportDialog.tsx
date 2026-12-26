import { useI18n } from '../i18n/useI18n'
import { EXPORT_DPI_OPTIONS, type ExportDpi } from '../lib/types'

type ExportDialogProps = {
  dpi: ExportDpi
  busy: boolean
  progress: string | null
  onDpiChange: (dpi: ExportDpi) => void
  onConfirm: () => void
  onClose: () => void
}

export function ExportDialog({
  dpi,
  busy,
  progress,
  onDpiChange,
  onConfirm,
  onClose,
}: ExportDialogProps) {
  const { t } = useI18n()

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-labelledby="export-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="export-title">{t.exportTitle}</h2>
        <p>{t.exportBody}</p>
        <fieldset>
          <legend>{t.exportDpi}</legend>
          <div className="dpi-row">
            {EXPORT_DPI_OPTIONS.map((option) => (
              <label key={option}>
                <input
                  type="radio"
                  name="dpi"
                  checked={dpi === option}
                  onChange={() => onDpiChange(option)}
                />
                {option} DPI
              </label>
            ))}
          </div>
        </fieldset>
        {progress ? <p className="muted">{progress}</p> : null}
        <div className="modal-actions">
          <button type="button" onClick={onClose} disabled={busy}>
            {t.exportCancel}
          </button>
          <button
            type="button"
            className="primary"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? t.exporting.replace('{current}', '…').replace('{total}', '…') : t.exportConfirm}
          </button>
        </div>
      </div>
    </div>
  )
}
