import { expect, openGenerator, test, DEFAULT_THEME, rgb } from './fixtures'

test.beforeEach(async ({ page }) => {
  await openGenerator(page)
})

test('starts with the default theme', async ({ page }) => {
  await expect(page.locator('#primary')).toHaveValue(DEFAULT_THEME.primary)
  await expect(page.locator('#secondary')).toHaveValue(DEFAULT_THEME.secondary)
  await expect(page.getByTestId('preview-avatar')).toHaveCSS(
    'background-color',
    rgb(DEFAULT_THEME.primary)
  )
})

test('derives contrast, shade and tint from a typed primary colour', async ({
  page
}) => {
  await page.locator('#primary').fill('#1a73e8')

  await expect(page.locator('#primaryContrast')).toHaveValue('#ffffff')
  await expect(page.locator('#primaryShade')).toHaveValue('#0055ca')
  await expect(page.locator('#primaryTint')).toHaveValue('#3891ff')
})

test('derives secondary colours without touching the primary ones', async ({
  page
}) => {
  await page.locator('#secondary').fill('#2e7d32')

  await expect(page.locator('#secondaryContrast')).toHaveValue('#ffffff')
  await expect(page.locator('#secondaryShade')).toHaveValue('#105f14')
  await expect(page.locator('#secondaryTint')).toHaveValue('#4c9b50')
  await expect(page.locator('#primary')).toHaveValue(DEFAULT_THEME.primary)
  await expect(page.locator('#primaryShade')).toHaveValue(
    DEFAULT_THEME.primaryShade
  )
})

test('accepts a hex colour typed without the hash', async ({ page }) => {
  await page.locator('#primary').fill('1a73e8')

  await expect(page.locator('#primaryShade')).toHaveValue('#0055ca')
  await expect(page.getByTestId('preview-avatar')).toHaveCSS(
    'background-color',
    rgb('#1a73e8')
  )
})

test('ignores an invalid colour and keeps the last valid theme', async ({
  page
}) => {
  const primary = page.locator('#primary')
  const avatar = page.getByTestId('preview-avatar')
  await primary.fill('#1a73e8')
  await expect(page.locator('#primaryShade')).toHaveValue('#0055ca')

  for (const invalid of ['not a colour', '#12345', '#1a73e8z', '#gggggg']) {
    await primary.fill(invalid)
    await expect(primary).toHaveValue(invalid)
    await expect(page.locator('#primaryShade')).toHaveValue('#0055ca')
    await expect(page.locator('#primaryTint')).toHaveValue('#3891ff')
    await expect(avatar).toHaveCSS('background-color', rgb('#1a73e8'))
  }

  await page.reload()
  await expect(primary).toHaveValue('#1a73e8')
})

// Known defect: every colour picker is remounted after each theme change
// (ColorPickerField is declared inside ThemeGenerator's render), so typing
// loses focus as soon as the first three characters form a valid short hex.
test.fail(
  'keeps focus while a colour is typed key by key',
  async ({ page }) => {
    const primary = page.locator('#primary')
    await primary.click()
    await primary.press('ControlOrMeta+a')
    await primary.press('Backspace')
    await primary.pressSequentially('#1a73e8')

    await expect(primary).toBeFocused()
    await expect(primary).toHaveValue('#1a73e8')
    await expect(page.locator('#primaryShade')).toHaveValue('#0055ca')
  }
)

test('warns about low secondary contrast and clears the warning when fixed', async ({
  page
}) => {
  // The default primary (#ed174c on white, about 4.35:1) already warns
  await expect(
    page.getByText(/Primary\/Primary Contrast ratio \(4\.\d\d\)/)
  ).toBeVisible()
  const secondaryWarning = page.getByText(
    /Secondary\/Secondary Contrast ratio \(1\.00\)/
  )
  await expect(secondaryWarning).toBeHidden()

  await page.locator('#secondaryContrast').fill('#fcdce4')
  await expect(secondaryWarning).toBeVisible()

  await page.locator('#secondaryContrast').fill('#000000')
  await expect(secondaryWarning).toBeHidden()
})

test('clears the primary warning once its contrast passes, and hides the panel', async ({
  page
}) => {
  const concerns = page.getByText('Accessibility Concerns:')
  await expect(concerns).toBeVisible()

  // Black on #ed174c is about 4.83:1, above the 4.5:1 threshold
  await page.locator('#primaryContrast').fill('#000000')

  await expect(page.getByText(/Primary\/Primary Contrast ratio/)).toBeHidden()
  await expect(concerns).toBeHidden()
})
