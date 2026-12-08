import { expect, test } from '@playwright/test'

test.describe('authentication', () => {
  test('should redirect anonymous visitors to the login', async ({ page }) => {
    await page.goto('/budgets')

    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByRole('heading', { name: 'CashTrack' })).toBeVisible()
  })

  test('should stay on the login when the form is empty', async ({ page }) => {
    await page.goto('/login')

    await page.locator('form button[type="submit"]').click()

    await expect(page.locator('#username')).toBeFocused()
    await expect(page).toHaveURL(/\/login$/)
  })

  test('should reject wrong credentials', async ({ page }) => {
    await page.goto('/login')
    await page.locator('#username').fill('admin')
    await page.locator('#password').fill('wrong')

    await page.locator('form button[type="submit"]').click()

    await expect(page.getByText('Credenciales incorrectas')).toBeVisible()
    await expect(page).toHaveURL(/\/login$/)
  })

  test('should open the dashboard after a valid login', async ({ page }) => {
    await page.goto('/login')
    await page.locator('#username').fill('admin')
    await page.locator('#password').fill('admin123')

    await page.locator('form button[type="submit"]').click()

    await expect(page).toHaveURL(/\/dashboard/)
    await expect(page.getByRole('heading', { name: 'CashTrack' }).first()).toBeVisible()
  })

  test('should keep the session when navigating to a protected route', async ({ page }) => {
    await page.goto('/login')
    await page.locator('#username').fill('jugaz')
    await page.locator('#password').fill('jugaz')
    await page.locator('form button[type="submit"]').click()
    await expect(page).toHaveURL(/\/dashboard/)

    await page.goto('/budgets')

    await expect(page).toHaveURL(/\/budgets$/)
  })
})
