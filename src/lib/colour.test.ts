import { describe, expect, test } from 'bun:test'
import {
  generateShade,
  generateTint,
  getContrastRatio,
  getOptimalContrast
} from './colour'

describe('getContrastRatio', () => {
  test('is 21 for black on white in either order', () => {
    expect(getContrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(getContrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5)
  })

  test('is 1 for identical colours', () => {
    expect(getContrastRatio('#ed174c', '#ed174c')).toBe(1)
  })

  test('accepts hex without a leading hash', () => {
    expect(getContrastRatio('000000', 'ffffff')).toBeCloseTo(21, 5)
  })

  test('falls back to 1 for invalid hex', () => {
    expect(getContrastRatio('#fff', '#000000')).toBe(1)
    expect(getContrastRatio('not a colour', '#000000')).toBe(1)
  })
})

describe('getOptimalContrast', () => {
  test('picks black on light colours and white on dark ones', () => {
    expect(getOptimalContrast('#fcdce4')).toBe('#000000')
    expect(getOptimalContrast('#ed174c')).toBe('#ffffff')
  })

  test('falls back to white for invalid hex', () => {
    expect(getOptimalContrast('nope')).toBe('#ffffff')
  })
})

describe('shades and tints', () => {
  test('match the default theme', () => {
    expect(generateShade('#ed174c')).toBe('#cf002e')
    expect(generateTint('#ed174c')).toBe('#ff356a')
  })

  test('clamp each channel to the valid range', () => {
    expect(generateShade('#000000')).toBe('#000000')
    expect(generateTint('#ffffff')).toBe('#ffffff')
  })

  test('return invalid input unchanged', () => {
    expect(generateShade('nope')).toBe('nope')
  })
})

describe('derived colour invariants', () => {
  const samples = [
    '#000000',
    '#ffffff',
    '#ed174c',
    '#fcdce4',
    '#1a73e8',
    '#0f9d58',
    '#808080',
    '#1E1E1E',
    'ffd54f'
  ]
  const channels = (hex: string) =>
    [1, 3, 5].map((i) =>
      Number.parseInt(hex.replace('#', '').slice(i - 1, i + 1), 16)
    )

  test.each(samples)('%s gives lowercase six-digit shade and tint', (base) => {
    expect(generateShade(base)).toMatch(/^#[0-9a-f]{6}$/)
    expect(generateTint(base)).toMatch(/^#[0-9a-f]{6}$/)
  })

  test.each(samples)(
    '%s: every shade channel is darker and every tint channel lighter, by up to 30',
    (base) => {
      const b = channels(base)
      const shade = channels(generateShade(base))
      const tint = channels(generateTint(base))
      b.forEach((value, i) => {
        expect(shade[i]).toBe(Math.max(0, value - 30))
        expect(tint[i]).toBe(Math.min(255, value + 30))
      })
    }
  )

  test.each(samples)('%s gets black or white contrast text', (base) => {
    expect(['#000000', '#ffffff']).toContain(getOptimalContrast(base))
  })

  test('contrast ratio is symmetric and between 1 and 21', () => {
    for (const a of samples) {
      for (const b of samples) {
        const ratio = getContrastRatio(a, b)
        expect(ratio).toBeGreaterThanOrEqual(1)
        expect(ratio).toBeLessThanOrEqual(21)
        expect(ratio).toBeCloseTo(getContrastRatio(b, a), 10)
      }
    }
  })
})
