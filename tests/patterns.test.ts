import { describe, expect, it } from 'vitest'
import {
  findEmails,
  findIbans,
  findPhones,
  findSearchMatches,
  isValidIbanChecksum,
} from '../src/lib/patterns'
import { buildPageText, searchPagePattern, searchPageText } from '../src/lib/textSearch'
import type { PageTextIndex } from '../src/lib/types'

describe('pattern detection', () => {
  it('finds emails and ignores incomplete addresses', () => {
    const matches = findEmails('Write to billing@example.com or not-an-email@')
    expect(matches.map((match) => match.value)).toEqual(['billing@example.com'])
  })

  it('accepts valid IBANs and rejects bad checksums', () => {
    expect(isValidIbanChecksum('DE89 3704 0044 0532 0130 00')).toBe(true)
    expect(isValidIbanChecksum('DE00 3704 0044 0532 0130 00')).toBe(false)
    const matches = findIbans(
      'Pay to DE89 3704 0044 0532 0130 00 or DE00 3704 0044 0532 0130 00',
    )
    expect(matches).toHaveLength(1)
    expect(matches[0]?.value.replace(/\s/g, '')).toBe('DE89370400440532013000')
  })

  it('finds phone numbers without matching ISO dates', () => {
    const matches = findPhones('Call +49 30 1234567 on 2024-05-01')
    expect(matches.some((match) => match.value.includes('1234567'))).toBe(true)
    expect(matches.some((match) => match.value.includes('2024-05-01'))).toBe(
      false,
    )
  })

  it('finds case-insensitive search matches', () => {
    const matches = findSearchMatches('Invoice INV-100 and inv-100', 'inv-100')
    expect(matches).toHaveLength(2)
  })
})

describe('PDF text coordinate search', () => {
  const page: PageTextIndex = {
    pageIndex: 0,
    viewportWidth: 200,
    viewportHeight: 100,
    items: [
      {
        str: 'Account DE89 3704 0044 0532 0130 00',
        transform: [1, 0, 0, 1, 10, 70],
        width: 160,
        height: 10,
        hasEOL: true,
      },
      {
        str: 'billing@example.com',
        transform: [1, 0, 0, 1, 10, 50],
        width: 90,
        height: 10,
        hasEOL: true,
      },
    ],
  }

  const viewport = {
    width: 200,
    height: 100,
    convertToViewportPoint(x: number, y: number) {
      return [x, 100 - y]
    },
  }

  it('maps concatenated page text back to item boxes', () => {
    const built = buildPageText(page.items)
    expect(built.text).toContain('billing@example.com')
    const matches = searchPageText(page, viewport, 'billing@example.com')
    expect(matches).toHaveLength(1)
    expect(matches[0]?.pageIndex).toBe(0)
    expect(matches[0]?.rect.width).toBeGreaterThan(0.2)
    expect(matches[0]?.rect.y).toBeGreaterThan(0.3)
  })

  it('locates IBAN pattern boxes on a page', () => {
    const matches = searchPagePattern(page, viewport, 'iban')
    expect(matches).toHaveLength(1)
    expect(matches[0]?.text.replace(/\s/g, '')).toContain('DE89370400440532013000')
    expect(matches[0]?.rect.height).toBeGreaterThan(0)
  })
})
