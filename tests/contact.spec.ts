import { expect, openGenerator, test } from './fixtures'

test.beforeEach(async ({ page }) => {
  await openGenerator(page)
})

test('enables Contact Support only once name and organisation are filled', async ({
  page
}) => {
  const contact = page.getByRole('button', { name: 'Contact Support' })
  await expect(contact).toBeDisabled()

  await page.getByLabel('Your Name').fill('Ada')
  await expect(contact).toBeDisabled()
  await page.getByLabel('Organization').fill('Analytical Engines')
  await expect(contact).toBeEnabled()

  // Clearing either field disables it again
  await page.getByLabel('Your Name').fill('')
  await expect(contact).toBeDisabled()
})

test('does not keep contact details after a reload', async ({ page }) => {
  await page.getByLabel('Your Name').fill('Ada')
  await page.getByLabel('Organization').fill('Analytical Engines')

  await page.reload()

  await expect(page.getByLabel('Your Name')).toHaveValue('')
  await expect(page.getByLabel('Organization')).toHaveValue('')
  await expect(
    page.getByRole('button', { name: 'Contact Support' })
  ).toBeDisabled()
})
