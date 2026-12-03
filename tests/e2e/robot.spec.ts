import { test, expect } from '@playwright/test'

async function seek(page: import('@playwright/test').Page, progress: number) {
  await page.locator('#robot-delivery').evaluate((root, value) => {
    const sticky = root.querySelector('.robot-stage') as HTMLElement
    const top = parseFloat(getComputedStyle(sticky).top) || 0
    window.scrollTo({top: window.scrollY + root.getBoundingClientRect().top - top + (root.clientHeight - sticky.clientHeight) * value, behavior: 'instant'})
  }, progress)
}

for (const width of [390, 1440]) {
  test(`robot advances and reverses the scroll sequence at ${width}px`, async ({ page }) => {
    await page.setViewportSize({width, height: 850})
    const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
    await page.goto('/')
    await seek(page, .15)
    const stage = page.locator('.robot-stage')
    await expect(stage).toHaveAttribute('data-delivery-stage', 'approach')
    await expect(page.getByRole('heading', {name: 'A little note for you'})).toHaveCount(0)
    await seek(page, .43)
    await expect(stage).toHaveAttribute('data-delivery-stage', 'offer')
    const top = await stage.evaluate(el => el.getBoundingClientRect().top)
    expect(top).toBeCloseTo(width <= 520 ? 64 : 78, 0)
    await seek(page, .66)
    await expect(stage).toHaveAttribute('data-delivery-stage', 'deliver')
    await seek(page, .85)
    await expect(stage).toHaveAttribute('data-delivery-stage', 'read')
    await expect(page.getByRole('heading', {name: 'A little note for you'})).toBeVisible()
    await expect(page.getByRole('button', {name: /Replay delivery/})).toBeEnabled()
    await page.getByRole('button', {name: /Replay delivery/}).click()
    await expect(stage).toHaveAttribute('data-delivery-stage', 'approach', {timeout: 10000})
    await page.getByRole('button', {name: /Receive the note/}).click()
    await expect(stage).toHaveAttribute('data-delivery-stage', 'read', {timeout: 10000})
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1)
    expect(errors).toEqual([])
  })
}
test('reduced-motion keeps message accessible without a scroll sequence', async ({ page }) => {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await page.goto('/')
  await page.locator('#robot-delivery').scrollIntoViewIfNeeded()
  await expect(page.getByRole('heading', {name: 'A little note for you'})).toBeVisible()
  await expect(page.locator('.robot-stage')).toHaveAttribute('data-delivery-stage', 'read')
  await expect(page.getByRole('button', {name: /Receive the note/})).toHaveCount(0)
})

test('robot follows the journeys and preserves the following homepage sections', async ({ page }) => {
  await page.goto('/')
  const order = await page.locator('#robot-delivery').evaluate(el => ({
    previous: el.previousElementSibling?.className,
    next: el.nextElementSibling?.className,
    hasFaq: Boolean(document.querySelector('.faq-section')),
    hasCta: Boolean(document.querySelector('.cta-section')),
  }))
  expect(order.previous).toContain('journey-section')
  expect(order.next).toContain('articles-section')
  expect(order.hasFaq).toBe(true)
  expect(order.hasCta).toBe(true)
})
