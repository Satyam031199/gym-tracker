import { expect, test } from '@playwright/test'

/**
 * Google sign-in. A real Google login cannot be automated, so these tests check that the button
 * starts the flow and that a failed return shows an error. No accounts are created.
 */
for (const view of ['sign-in', 'sign-up'] as const) {
  test(`${view} starts Google sign-in with the right return addresses`, async ({ page, baseURL }) => {
    await page.goto(`/auth/${view}`)
    // Stop at the request: the real flow would leave for Google.
    let body: Record<string, unknown> | null = null
    await page.route('**/api/auth/sign-in/social', async (route) => {
      body = route.request().postDataJSON()
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ url: `${baseURL}/blank`, redirect: true }) })
    })
    await page.getByRole('button', { name: 'Continue with Google' }).click()
    await expect.poll(() => body).not.toBeNull()
    expect(body).toMatchObject({
      provider: 'google',
      callbackURL: `${baseURL}/log`,
      errorCallbackURL: `${baseURL}/auth/${view}`,
    })
  })
}

test('a failed or cancelled Google sign-in shows an error', async ({ page }) => {
  await page.goto('/auth/sign-in?error=access_denied')
  await expect(page.locator('form [role=alert]')).toHaveText('Google sign-in was cancelled or did not work. Try again.')
})

test('without an error the sign-in page shows no alert', async ({ page }) => {
  await page.goto('/auth/sign-in')
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeEnabled()
  await expect(page.locator('form [role=alert]')).toHaveCount(0)
})
