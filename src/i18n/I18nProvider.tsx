import { useMemo, useState, type ReactNode } from 'react'
import { detectLocale, formatMessage, messages, type Locale } from './messages'
import { I18nContext, type I18nContextValue } from './useI18n'

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => detectLocale())
  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      t: messages[locale],
      tf: formatMessage,
    }),
    [locale],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
