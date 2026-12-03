import { test, expect } from '@playwright/test'

test('each practitioner opens the right portrait and information with a desktop split layout', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  const section = page.locator('#mentors')
  const slot = section.locator('.mentor-stage-slot')
  const initialCard = section.getByRole('button', { name: /Product practitioner/ })
  await slot.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await initialCard.click({ trial: true })
  const initialPosition = await slot.evaluate(el => ({ top: el.getBoundingClientRect().top, scroll: window.scrollY }))
  for (const [title, image, topic] of [
    ['Product practitioner', 'product.svg', 'Customer discovery'],
    ['Engineering practitioner', 'engineering.svg', 'Software architecture'],
    ['AI practitioner', 'ai.svg', 'Applied AI workflow'],
  ]) {
    const panel = page.locator('#mentor-profile')
    if (title === 'Product practitioner') await initialCard.click()
    else await panel.getByRole('button', { name: title, exact: true }).click()
    await expect(slot.locator(':scope > #mentor-profile')).toHaveCount(1)
    await expect(section.locator('.mentor-layout')).toHaveCount(0)
    await expect(panel.getByRole('button', { name: title, exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(panel.getByRole('heading', { name: title })).toBeVisible()
    await expect(panel.locator('img')).toHaveAttribute('src', '/mentors/' + image)
    await expect(panel).toContainText(topic)
    await expect.poll(() => panel.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
    // Wait for the FLIP transform to finish; desktop needs no scrolling.
    await expect.poll(() => panel.locator('.mentor-profile-portrait').evaluate(el => el.getAnimations().length)).toBe(0)
    const layout = await panel.evaluate(el => {
      const portrait = el.querySelector('.mentor-profile-portrait')!.getBoundingClientRect()
      const info = el.querySelector('.mentor-profile-info')!.getBoundingClientRect()
      return { portraitRight: portrait.right, infoLeft: info.left }
    })
    expect(layout.portraitRight).toBeLessThan(layout.infoLeft)
    const position = await slot.evaluate(el => ({ top: el.getBoundingClientRect().top, scroll: window.scrollY }))
    expect(Math.abs(position.top - initialPosition.top)).toBeLessThan(2)
    expect(Math.abs(position.scroll - initialPosition.scroll)).toBeLessThan(2)
  }
  await page.keyboard.press('Escape')
  await expect(page.locator('#mentor-profile')).toHaveCount(0)
  await expect(section.getByRole('button', { name: /AI practitioner/ })).toBeFocused()
  await expect(page.locator('#robot-delivery')).toHaveCount(1)
  await expect(page.locator('.journey-section')).toHaveCount(1)
  expect(errors).toEqual([])
})

test.describe('touch-friendly mobile mentorship', () => {
  test.use({ hasTouch: true, isMobile: true })
  for (const width of [320, 390, 620]) {
    test(`profiles expand horizontally, switch and close on a ${width}px touch screen`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      const errors: string[] = []
      page.on('pageerror', error => errors.push(error.message))
      await page.goto('/')
      const section = page.locator('#mentors')
      const slot = section.locator('.mentor-stage-slot')
      const card = section.getByRole('button', { name: /Engineering practitioner/ })
      await card.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await card.tap()
      const panel = slot.locator(':scope > #mentor-profile')
      await expect(panel.getByRole('heading', { name: 'Engineering practitioner' })).toBeVisible()
      await expect(section.locator('.mentor-layout')).toHaveCount(0)
      await expect.poll(() => panel.locator('.mentor-profile-portrait').evaluate(el => el.getAnimations().length)).toBe(0)
      await expect.poll(() => slot.evaluate(el => {
        const top = el.getBoundingClientRect().top
        const header = document.querySelector('header')!.getBoundingClientRect().height
        return top >= header + 8 && top <= header + 65
      })).toBe(true)
      const layout = await panel.evaluate(el => {
        const portrait = el.querySelector('.mentor-profile-portrait')!.getBoundingClientRect()
        const heading = el.querySelector('.mentor-profile-heading')!.getBoundingClientRect()
        const details = el.querySelector('.mentor-profile-details')!.getBoundingClientRect()
        const controls = el.querySelector('.mentor-profile-header')!.getBoundingClientRect()
        const close = el.querySelector('.mentor-close')!.getBoundingClientRect()
        const tab = el.querySelector('.mentor-profile-switch button')!.getBoundingClientRect()
        return { portraitRight: portrait.right, headingLeft: heading.left, portraitBottom: portrait.bottom,
          detailsTop: details.top, controlsBottom: controls.bottom, portraitTop: portrait.top,
          closeHeight: close.height, tabHeight: tab.height }
      })
      expect(layout.portraitRight).toBeLessThan(layout.headingLeft)
      expect(layout.portraitBottom).toBeLessThan(layout.detailsTop)
      expect(layout.controlsBottom).toBeLessThan(layout.portraitTop)
      expect(layout.closeHeight).toBeGreaterThanOrEqual(44)
      expect(layout.tabHeight).toBeGreaterThanOrEqual(44)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1)

      // The controls stay in view and switching roles does not scroll the page.
      for (const [title, image] of [['AI practitioner', 'ai.svg'], ['Product practitioner', 'product.svg']]) {
        const position = await page.evaluate(() => window.scrollY)
        await panel.getByRole('button', { name: title, exact: true }).tap()
        await expect(panel.getByRole('heading', { name: title })).toBeVisible()
        await expect(panel.getByRole('button', { name: title, exact: true })).toHaveAttribute('aria-pressed', 'true')
        await expect(panel.locator('img')).toHaveAttribute('src', '/mentors/' + image)
        await expect.poll(() => panel.locator('.mentor-profile-portrait').evaluate(el => el.getAnimations().length)).toBe(0)
        expect(Math.abs(await page.evaluate(() => window.scrollY) - position)).toBeLessThan(2)
      }

      const close = panel.getByRole('button', { name: 'Close practitioner profile' })
      await expect(close).toBeInViewport()
      await close.tap()
      await expect(panel).toHaveCount(0)
      const restored = section.getByRole('button', { name: /Product practitioner/ })
      await expect(restored).toBeFocused()
      await expect(restored).toBeInViewport()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1)
      expect(errors).toEqual([])
    })
  }
})

test('reduced motion opens a profile without movement', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('#mentors').getByRole('button', { name: /AI practitioner/ }).click()
  const panel = page.locator('#mentor-profile')
  await expect(panel.getByRole('heading', { name: 'AI practitioner' })).toBeVisible()
  expect(await panel.locator('.mentor-profile-portrait').evaluate(el => el.getAnimations().length)).toBe(0)
})
