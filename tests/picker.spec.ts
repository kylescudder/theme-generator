import { expect, openGenerator, pickerFor, test } from './fixtures'

test.beforeEach(async ({ page }) => {
  await openGenerator(page)
})

async function derivedPrimary(page: import('@playwright/test').Page) {
  return {
    primary: await page.locator('#primary').inputValue(),
    shade: await page.locator('#primaryShade').inputValue(),
    tint: await page.locator('#primaryTint').inputValue()
  }
}

test('picks a primary colour with the colour picker', async ({ page }) => {
  const primary = page.locator('#primary')
  const before = await derivedPrimary(page)

  // Clicking the hue strip commits a new colour when the pointer is released
  await pickerFor(page, 'primary')
    .getByRole('slider', { name: 'Hue' })
    .click({ position: { x: 40, y: 8 } })

  await expect(primary).not.toHaveValue(before.primary)
  await expect(primary).toHaveValue(/^#[0-9a-f]{6}$/i)
  // Derived colours must follow the committed primary, not stay stale
  await expect(page.locator('#primaryShade')).not.toHaveValue(before.shade)
  await expect(page.locator('#primaryTint')).not.toHaveValue(before.tint)

  const picked = await primary.inputValue()
  await page.reload()
  await expect(primary).toHaveValue(picked)
})

test('picks a primary colour by dragging on a touch screen @mobile', async ({
  page
}) => {
  const primary = page.locator('#primary')
  const before = await derivedPrimary(page)
  const hue = pickerFor(page, 'primary').getByRole('slider', { name: 'Hue' })
  await hue.scrollIntoViewIfNeeded()
  const box = (await hue.boundingBox())!
  const y = box.y + box.height / 2

  // A real touch drag through Chromium's input pipeline. Unlike a tap, a drag
  // fires no compatibility mouse events, so only the touch handlers can commit.
  const cdp = await page.context().newCDPSession(page)
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: x === undefined ? [] : [{ x, y }]
    })
  await touch('touchStart', box.x + 20)
  for (const fraction of [0.2, 0.3, 0.4]) {
    await touch('touchMove', box.x + box.width * fraction)
  }
  await touch('touchEnd')

  await expect(primary).not.toHaveValue(before.primary)
  await expect(page.locator('#primaryShade')).not.toHaveValue(before.shade)

  const picked = await primary.inputValue()
  await page.reload()
  await expect(primary).toHaveValue(picked)
})

// Known defect: the picker only commits on mouse or touch release, so arrow
// keys on its sliders change the preview swatch but never the theme.
test.fail('picks a primary colour with the keyboard', async ({ page }) => {
  const before = await derivedPrimary(page)
  const hue = pickerFor(page, 'primary').getByRole('slider', { name: 'Hue' })

  await hue.focus()
  for (let i = 0; i < 10; i++) await hue.press('ArrowRight')

  await expect(page.locator('#primaryShade')).not.toHaveValue(before.shade)
  await page.reload()
  await expect(page.locator('#primary')).not.toHaveValue(before.primary)
})
