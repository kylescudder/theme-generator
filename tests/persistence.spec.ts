import {
  COLOUR_FIELDS,
  DEFAULT_THEME,
  STORAGE_KEY,
  expect,
  openGenerator,
  rgb,
  seedStoredTheme,
  test
} from './fixtures'

test('keeps primary, secondary and hand-picked colours after a reload', async ({
  page
}) => {
  await openGenerator(page)
  await page.locator('#primary').fill('#0f9d58')
  await page.locator('#secondary').fill('#2e7d32')
  // A hand-picked shade is kept until the primary changes again
  await page.locator('#primaryShade').fill('#123456')
  await expect(page.locator('#primaryShade')).toHaveValue('#123456')

  await page.reload()

  await expect(page.locator('#primary')).toHaveValue('#0f9d58')
  await expect(page.locator('#primaryTint')).toHaveValue('#2dbb76')
  await expect(page.locator('#primaryShade')).toHaveValue('#123456')
  await expect(page.locator('#secondary')).toHaveValue('#2e7d32')
  await expect(page.locator('#secondaryShade')).toHaveValue('#105f14')
  await expect(page.getByTestId('preview-avatar')).toHaveCSS(
    'background-color',
    rgb('#0f9d58')
  )
})

test('loads a theme saved by an earlier visit', async ({ page }) => {
  const saved = {
    ...DEFAULT_THEME,
    primary: '#1a73e8',
    primaryShade: '#0055ca',
    primaryTint: '#3891ff',
    secondary: '#ffd54f',
    secondaryShade: '#e1b731',
    secondaryTint: '#fff36d'
  }
  await seedStoredTheme(
    page,
    JSON.stringify({ state: { colors: saved }, version: 0 })
  )

  await openGenerator(page)

  for (const field of COLOUR_FIELDS) {
    await expect(page.locator(`#${field}`)).toHaveValue(saved[field])
  }
  await expect(page.getByTestId('preview-avatar')).toHaveCSS(
    'background-color',
    rgb('#1a73e8')
  )
})

test('falls back to the default theme when the saved theme is unreadable', async ({
  page
}) => {
  await seedStoredTheme(page, '{"state": {"colors": ')

  await openGenerator(page)

  for (const field of COLOUR_FIELDS) {
    await expect(page.locator(`#${field}`)).toHaveValue(DEFAULT_THEME[field])
  }

  // Editing replaces the damaged value with a readable theme
  await page.locator('#primary').fill('#1a73e8')
  await expect
    .poll(() =>
      page.evaluate((key) => {
        try {
          return JSON.parse(localStorage.getItem(key) ?? '').state.colors
            .primary
        } catch {
          return 'unreadable'
        }
      }, STORAGE_KEY)
    )
    .toBe('#1a73e8')
})

// Known defect: zustand's default shallow merge replaces the whole colour set
// with a partial saved one, so colours missing from storage become empty
// inputs instead of falling back to their defaults.
test.fail(
  'fills colours missing from a saved theme with defaults',
  async ({ page }) => {
    await seedStoredTheme(
      page,
      JSON.stringify({ state: { colors: { primary: '#1a73e8' } }, version: 0 })
    )

    await openGenerator(page)

    await expect(page.locator('#primary')).toHaveValue('#1a73e8')
    await expect(page.locator('#secondary')).toHaveValue(
      DEFAULT_THEME.secondary
    )
    await expect(page.locator('#secondaryShade')).toHaveValue(
      DEFAULT_THEME.secondaryShade
    )
  }
)

test('starts every visitor with the default theme', async ({
  browser
}, testInfo) => {
  // One visitor's theme must not leak into a fresh browser profile
  const first = await browser.newContext()
  const firstPage = await first.newPage()
  await openGenerator(firstPage)
  await firstPage.locator('#primary').fill('#1a73e8')
  await expect(firstPage.locator('#primaryShade')).toHaveValue('#0055ca')
  await first.close()

  const second = await browser.newContext()
  const secondPage = await second.newPage()
  await openGenerator(secondPage)
  await expect(secondPage.locator('#primary')).toHaveValue(
    DEFAULT_THEME.primary
  )
  await testInfo.attach('second-visitor', {
    body: await secondPage.screenshot(),
    contentType: 'image/png'
  })
  await second.close()
})
