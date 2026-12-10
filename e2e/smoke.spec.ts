import { expect, test } from '@playwright/test'

test('로그인하지 않고 홈에 들어가면 로그인 화면으로 이동한다', async ({ page }) => {
  await page.goto('/')

  await expect(page).toHaveURL(/\/auth\/login/)
  await expect(page).toHaveTitle('투여 기록')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('투여 기록')
  await expect(page.getByRole('button', { name: '로그인' })).toBeVisible()
})
