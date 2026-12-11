import {
  COLOUR_FIELDS,
  DEFAULT_THEME,
  downloadTheme,
  expect,
  openGenerator,
  test
} from './fixtures'

test.beforeEach(async ({ page }) => {
  await openGenerator(page)
})

test('downloads the current theme as JSON', async ({ page }) => {
  await page.locator('#primary').fill('#1a73e8')

  const theme = await downloadTheme(page)

  expect(theme).toMatchObject({
    primary: '#1a73e8',
    primaryContrast: '#ffffff',
    primaryShade: '#0055ca',
    primaryTint: '#3891ff',
    secondary: '#fcdce4'
  })
})

test('downloads exactly the theme fields, matching every colour on screen', async ({
  page
}) => {
  await page.locator('#primary').fill('#1a73e8')
  await page.locator('#secondary').fill('#2e7d32')
  await page.locator('#secondaryTint').fill('#abcdef')

  const theme = await downloadTheme(page)

  expect(Object.keys(theme).sort()).toEqual(Object.keys(DEFAULT_THEME).sort())
  for (const field of COLOUR_FIELDS) {
    expect(theme[field], field).toBe(
      await page.locator(`#${field}`).inputValue()
    )
  }
  expect(theme.secondaryTint).toBe('#abcdef')
})

test('downloads the saved theme after a reload', async ({ page }) => {
  await page.locator('#primary').fill('#0f9d58')
  await page.reload()
  await expect(page.locator('#primary')).toHaveValue('#0f9d58')

  const theme = await downloadTheme(page)

  expect(theme.primary).toBe('#0f9d58')
  expect(theme.primaryShade).toBe('#007f3a')
})

test('does not export an invalid colour that was typed', async ({ page }) => {
  await page.locator('#primary').fill('#1a73e8')
  await page.locator('#primary').fill('#1a73e')

  const theme = await downloadTheme(page)

  expect(theme.primary).toBe('#1a73e8')
})
