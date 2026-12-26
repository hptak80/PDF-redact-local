import type { PatternKind } from './types'

export type PatternMatch = {
  kind: PatternKind | 'search'
  value: string
  start: number
  end: number
}

const EMAIL_RE =
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi

const IBAN_START_RE = /[A-Za-z]{2}\d{2}/g

const PHONE_RE =
  /(?:\+|00)?\d[\d\s()./-]{6,}\d/g

const IBAN_LENGTHS: Record<string, number> = {
  AL: 28, AD: 24, AT: 20, AZ: 28, BH: 22, BE: 16, BA: 20, BR: 29, BG: 22,
  CR: 22, HR: 21, CY: 28, CZ: 24, DK: 18, DO: 28, EE: 20, FO: 18, FI: 18,
  FR: 27, GE: 22, DE: 22, GI: 23, GR: 27, GL: 18, GT: 28, HU: 28, IS: 26,
  IE: 22, IL: 23, IT: 27, JO: 30, KZ: 20, XK: 20, KW: 30, LV: 21, LB: 28,
  LI: 21, LT: 20, LU: 20, MT: 31, MR: 27, MU: 30, MD: 24, MC: 27, ME: 22,
  NL: 18, MK: 19, NO: 15, PK: 24, PS: 29, PL: 28, PT: 25, QA: 29, RO: 24,
  SM: 27, SA: 24, RS: 22, SK: 24, SI: 19, ES: 24, SE: 24, CH: 21, TN: 24,
  TR: 26, AE: 23, GB: 22, VG: 24,
}

export function normalizeIban(value: string): string {
  return value.replace(/[\s-]/g, '').toUpperCase()
}

export function isValidIbanChecksum(iban: string): boolean {
  const compact = normalizeIban(iban)
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(compact)) return false
  const expectedLength = IBAN_LENGTHS[compact.slice(0, 2)]
  if (expectedLength && compact.length !== expectedLength) return false
  if (compact.length < 15 || compact.length > 34) return false

  const rearranged = compact.slice(4) + compact.slice(0, 4)
  let expanded = ''
  for (const char of rearranged) {
    const code = char.charCodeAt(0)
    expanded += code >= 65 && code <= 90 ? String(code - 55) : char
  }

  let remainder = 0
  for (const digit of expanded) {
    remainder = (remainder * 10 + Number(digit)) % 97
  }
  return remainder === 1
}

export function findEmails(text: string): PatternMatch[] {
  return collectMatches(text, EMAIL_RE, 'email')
}

export function findIbans(text: string): PatternMatch[] {
  const matches: PatternMatch[] = []
  const starts = text.matchAll(new RegExp(IBAN_START_RE.source, 'g'))

  for (const start of starts) {
    if (start.index === undefined) continue
    if (start.index > 0 && /[A-Za-z0-9]/.test(text[start.index - 1] ?? '')) {
      continue
    }

    const country = start[0].slice(0, 2).toUpperCase()
    const expectedLength = IBAN_LENGTHS[country]
    const maxLength = expectedLength ?? 34
    let compact = ''
    let end = start.index

    while (end < text.length && compact.length < maxLength) {
      const char = text[end] ?? ''
      if (/[A-Za-z0-9]/.test(char)) {
        compact += char.toUpperCase()
        end += 1
        continue
      }
      if ((char === ' ' || char === '-') && compact.length >= 4) {
        const next = text[end + 1] ?? ''
        if (/[A-Za-z0-9]/.test(next)) {
          end += 1
          continue
        }
      }
      break
    }

    if (expectedLength && compact.length !== expectedLength) continue
    if (!isValidIbanChecksum(compact)) continue
    if (end < text.length && /[A-Za-z0-9]/.test(text[end] ?? '')) continue

    matches.push({
      kind: 'iban',
      value: text.slice(start.index, end),
      start: start.index,
      end,
    })
  }

  return matches
}

export function findPhones(text: string): PatternMatch[] {
  return collectMatches(text, PHONE_RE, 'phone').filter((match) => {
    const digits = match.value.replace(/\D/g, '')
    if (digits.length < 8 || digits.length > 15) return false
    if (/^\d{4}$/.test(digits)) return false
    // Avoid matching ISO dates and plain years.
    if (/^\d{4}[-/.]\d{2}[-/.]\d{2}$/.test(match.value.trim())) return false
    return true
  })
}

export function findPattern(text: string, kind: PatternKind): PatternMatch[] {
  switch (kind) {
    case 'email':
      return findEmails(text)
    case 'iban':
      return findIbans(text)
    case 'phone':
      return findPhones(text)
  }
}

export function findSearchMatches(text: string, query: string): PatternMatch[] {
  const needle = query.trim()
  if (!needle) return []
  const haystack = text.toLocaleLowerCase()
  const target = needle.toLocaleLowerCase()
  const matches: PatternMatch[] = []
  let from = 0
  while (from <= haystack.length - target.length) {
    const index = haystack.indexOf(target, from)
    if (index === -1) break
    matches.push({
      kind: 'search',
      value: text.slice(index, index + needle.length),
      start: index,
      end: index + needle.length,
    })
    from = index + Math.max(1, target.length)
  }
  return matches
}

function collectMatches(
  text: string,
  regex: RegExp,
  kind: PatternKind,
): PatternMatch[] {
  const matches: PatternMatch[] = []
  const cloned = new RegExp(regex.source, regex.flags)
  for (const match of text.matchAll(cloned)) {
    if (match.index === undefined) continue
    matches.push({
      kind,
      value: match[0],
      start: match.index,
      end: match.index + match[0].length,
    })
  }
  return matches
}
