import { expect, openGenerator, rgb, test } from './fixtures'

test('renders the live preview screens', async ({ page }) => {
  await openGenerator(page)

  for (const screen of [
    'Jobs Screen',
    'Customers Screen',
    'Flow Details',
    'Section Details'
  ]) {
    await expect(page.getByRole('heading', { name: screen })).toBeVisible()
  }
})

test('repaints the live preview with the chosen primary colour', async ({
  page
}) => {
  await openGenerator(page)
  const avatar = page.getByTestId('preview-avatar')

  await page.locator('#primary').fill('#1a73e8')
  await expect(avatar).toHaveCSS('background-color', rgb('#1a73e8'))

  await page.locator('#primary').fill('#0f9d58')
  await expect(avatar).toHaveCSS('background-color', rgb('#0f9d58'))
})

test('fits a phone screen and still downloads the theme @mobile', async ({
  page
}) => {
  await openGenerator(page)

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  )
  expect(overflow).toBeLessThanOrEqual(0)

  // On a phone the controls stack above the preview
  const primaryBox = await page.locator('#primary').boundingBox()
  const previewBox = await page.getByTestId('preview-avatar').boundingBox()
  expect(primaryBox && previewBox).toBeTruthy()
  expect(previewBox!.y).toBeGreaterThan(primaryBox!.y)

  await page.locator('#primary').fill('#1a73e8')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download Theme' }).click()
  expect((await download).suggestedFilename()).toBe('custom-theme.json')
})

test.describe('unknown addresses', () => {
  // The browser logs the 404 response of the page itself
  test.use({ expectedConsoleErrors: [/status of 404 \(Not Found\)/] })

  test('shows a not-found page with a way back', async ({ page }) => {
    const response = await page.goto('/no-such-page')
    expect(response?.status()).toBe(404)
    await expect(page).toHaveTitle('Page not found - mpro5 Theme Generator')
    await expect(
      page.getByRole('heading', { name: 'Page not found' })
    ).toBeVisible()

    await page
      .getByRole('link', { name: 'Back to the mpro5 Theme Generator' })
      .click()
    await expect(page).toHaveURL('/')
    await expect(
      page.getByRole('heading', { name: 'mpro5 Theme Generator' })
    ).toBeVisible()
  })
})
