import { useState } from 'react'
import { useI18n } from '../i18n/useI18n'
import type { PatternKind, TextMatch } from '../lib/types'

type SearchPanelProps = {
  hasText: boolean
  matches: TextMatch[]
  busy: boolean
  onSearch: (query: string) => void
  onPattern: (kind: PatternKind) => void
  onAddAll: () => void
  onJump: (match: TextMatch) => void
}

export function SearchPanel({
  hasText,
  matches,
  busy,
  onSearch,
  onPattern,
  onAddAll,
  onJump,
}: SearchPanelProps) {
  const { t, tf } = useI18n()
  const [query, setQuery] = useState('')

  return (
    <aside className="search-panel">
      <h2>{t.search}</h2>
      <form
        className="search-form"
        onSubmit={(event) => {
          event.preventDefault()
          onSearch(query)
        }}
      >
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchPlaceholder}
        />
        <button type="submit" disabled={busy || !query.trim()}>
          {t.searchAction}
        </button>
      </form>
      <div className="pattern-row">
        <button type="button" disabled={busy} onClick={() => onPattern('iban')}>
          {t.patternIban}
        </button>
        <button type="button" disabled={busy} onClick={() => onPattern('email')}>
          {t.patternEmail}
        </button>
        <button type="button" disabled={busy} onClick={() => onPattern('phone')}>
          {t.patternPhone}
        </button>
      </div>
      {!hasText ? <p className="muted">{t.searchNoText}</p> : null}
      {hasText && matches.length === 0 ? (
        <p className="muted">{t.searchEmpty}</p>
      ) : null}
      {matches.length > 0 ? (
        <>
          <p>
            {matches.length === 1
              ? t.matchFound
              : tf(t.matchesFound, { count: matches.length })}
          </p>
          <button type="button" className="primary" onClick={onAddAll}>
            {t.addAllMatches}
          </button>
          <ul className="match-list">
            {matches.map((match, index) => (
              <li key={`${match.pageIndex}-${index}-${match.text}`}>
                <button type="button" onClick={() => onJump(match)}>
                  <span>p.{match.pageIndex + 1}</span>
                  {match.text}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </aside>
  )
}
