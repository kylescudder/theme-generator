import { readFile } from 'node:fs/promises'
import {
  expect,
  test as base,
  type Download,
  type Page
} from '@playwright/test'

export { expect }

export const STORAGE_KEY = 'theme-storage'

export const DEFAULT_THEME = {
  primary: '#ed174c',
  primaryRgb: '237,23,76',
  primaryContrast: '#ffffff',
  primaryContrastRgb: '255, 255, 255',
  primaryShade: '#d11443',
  primaryTint: '#ef2e5e',
  secondary: '#fcdce4',
  secondaryRgb: '252,220,228',
  secondaryContrast: '#000000',
  secondaryContrastRgb: '0,0,0',
  secondaryShade: '#dec2c9',
  secondaryTint: '#fce0e7'
}

export type Theme = typeof DEFAULT_THEME

/** The eight colours that have an input on the page */
export const COLOUR_FIELDS = [
  'primary',
  'primaryContrast',
  'primaryShade',
  'primaryTint',
  'secondary',
  'secondaryContrast',
  'secondaryShade',
  'secondaryTint'
] as const

/**
 * Every test fails on an uncaught page error or a console error, so a crash
 * cannot hide behind assertions that still happen to pass. A test that expects
 * a specific console error lists it with `test.use({ expectedConsoleErrors })`.
 */
export const test = base.extend<{
  expectedConsoleErrors: RegExp[]
  pageErrors: string[]
}>({
  expectedConsoleErrors: [[], { option: true }],
  pageErrors: [
    async ({ page, expectedConsoleErrors }, use) => {
      const errors: string[] = []
      page.on('pageerror', (error) =>
        errors.push(`pageerror: ${error.message}`)
      )
      page.on('console', (message) => {
        if (message.type() !== 'error') return
        const text = message.text()
        if (!expectedConsoleErrors.some((pattern) => pattern.test(text))) {
          errors.push(`console: ${text}`)
        }
      })
      await use(errors)
      expect(errors, 'page errors during the test').toEqual([])
    },
    { auto: true }
  ]
})

export async function openGenerator(page: Page) {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: 'mpro5 Theme Generator' })
  ).toBeVisible()
  // The island renders client-side; wait for the stored theme to populate it
  await expect(page.locator('#primary')).toHaveValue(/^#/)
}

/** The colour picker (hue slider, saturation area and hex input) for a field */
export function pickerFor(page: Page, id: string) {
  return page.locator('div.space-y-3', { has: page.locator(`#${id}`) })
}

export async function seedStoredTheme(page: Page, raw: string) {
  // Only before the first page load, so a later reload reads what the app saved
  await page.addInitScript(
    ([key, value]) => {
      if (!sessionStorage.getItem('e2e-seeded')) {
        sessionStorage.setItem('e2e-seeded', '1')
        localStorage.setItem(key, value)
      }
    },
    [STORAGE_KEY, raw]
  )
}

export async function downloadTheme(page: Page) {
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download Theme' }).click()
  const download: Download = await downloadPromise
  expect(download.suggestedFilename()).toBe('custom-theme.json')
  return JSON.parse(await readFile(await download.path(), 'utf8')) as Theme
}

export function rgb(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) =>
    Number.parseInt(hex.slice(i, i + 2), 16)
  )
  return `rgb(${r}, ${g}, ${b})`
}
