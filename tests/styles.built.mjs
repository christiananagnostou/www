import assert from 'node:assert/strict'
import { it } from 'node:test'
import { firefox } from 'playwright-core'

import { startBuiltApp } from './helpers/builtApp.mjs'

const isFocused = (locator) => locator.evaluate((el) => el === document.activeElement)
const drawerToggle = (page) => page.getByRole('button', { name: 'Toggle navigation menu' })

it('preserves no-JS styles and keyboard navigation across breakpoints', async (t) => {
  const site = await startBuiltApp()
  t.after(() => site.close())
  const browser = await firefox.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })

  await t.test('keeps descriptions at their authored size on rotation and respects larger text', async () => {
    for (const path of ['/articles', '/bookmarklets']) {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(site.origin + path)
      const sizes = () =>
        page
          .locator('main h1 + p, main p.summary')
          .evaluateAll((items) => items.map((el) => parseFloat(getComputedStyle(el).fontSize)))
      const portrait = await sizes()
      assert.ok(portrait.length >= 2, `Checked the intro and item descriptions on ${path}`)
      await page.setViewportSize({ width: 844, height: 390 })
      assert.deepEqual(await sizes(), portrait, `Rotation should not change the type scale on ${path}`)

      await page.evaluate(() => {
        const root = document.documentElement
        root.style.fontSize = `${parseFloat(getComputedStyle(root).fontSize) * 1.25}px`
      })
      const larger = await sizes()
      assert.ok(
        larger.every((size, i) => Math.abs(size / portrait[i] - 1.25) < 0.01),
        `Larger text on ${path}`
      )
    }
    // Desktop Firefox doesn't implement iOS autosizing. Check the optimized CSS, where Safari's prefix can be stripped.
    const urls = await page.locator('link[rel="stylesheet"]').evaluateAll((links) => links.map((link) => link.href))
    const sheets = await Promise.all(urls.map(async (url) => (await page.request.get(url)).text()))
    const rootRules = sheets.flatMap((sheet) => [...sheet.matchAll(/\bhtml\s*\{([^{}]*)\}/g)].map(([, rule]) => rule))
    for (const property of ['text-size-adjust', '-webkit-text-size-adjust']) {
      const declaration = new RegExp(`(?:^|;)\\s*${property}:\\s*100%(?:;|$)`)
      assert.ok(
        rootRules.some((rule) => declaration.test(rule)),
        `Keep ${property} on the document root`
      )
    }
  })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`${site.origin}/projects`)
  const heading = page.getByRole('heading', { name: 'Projects', exact: true })
  const family = await heading.evaluate((el) => getComputedStyle(el).fontFamily.replaceAll(/["']/g, '').split(/,\s*/))
  assert.deepEqual(family, ['Inter', 'Inter Fallback', 'system-ui', 'sans-serif'])

  await page.goto(`${site.origin}/lab`)
  const timeline = await page
    .locator('.gantt-bar[data-item-id]')
    .first()
    .evaluate((bar) => {
      for (let el = bar.parentElement; el; el = el.parentElement) {
        const css = getComputedStyle(el)
        if (css.overflowX === 'auto' && el.scrollWidth > el.clientWidth) {
          el.scrollLeft = 64
          return { scrollLeft: el.scrollLeft, scrollbar: css.scrollbarWidth }
        }
      }
      return null
    })
  assert.deepEqual(timeline, { scrollLeft: 64, scrollbar: 'none' })

  const staticWorks = page.getByRole('button', { name: 'Works' })
  for (const width of [767, 768, 390]) {
    await page.setViewportSize({ width, height: 844 })
    await staticWorks.waitFor({ state: width < 768 ? 'hidden' : 'visible' })
    assert.equal(await drawerToggle(page).isVisible(), width < 768, `Layout at ${width}px without hydration`)
  }

  const interactive = await browser.newPage({ hasTouch: true })
  await interactive.goto(`${site.origin}/contact`)
  await interactive.waitForFunction(() => window.next?.router?.isReady)
  const nav = interactive.getByRole('navigation', { name: 'Main Navigation' })
  const works = nav.getByRole('button', { name: 'Works' })
  const drawer = drawerToggle(interactive)
  for (const width of [1280, 390]) {
    await interactive.setViewportSize({ width, height: 844 })
    if (width === 390) await drawer.tap()
    await works.focus()
    await works.press('Tab')
    assert.ok(await isFocused(nav.getByRole('link', { name: 'Contact' })), 'Tab skips the closed submenu')
    await works.press('Enter')
    await interactive.keyboard.press('Tab')
    assert.ok(await isFocused(nav.getByRole('link', { name: 'Fitness' })), 'Tab enters the open submenu')
    await interactive.keyboard.press('Escape')
    assert.ok(await isFocused(works))
    assert.equal(await works.getAttribute('aria-expanded'), 'false')
  }

  await works.tap()
  await interactive.setViewportSize({ width: 767, height: 844 })
  assert.equal(await works.getAttribute('aria-expanded'), 'true', 'Resizing within the drawer keeps its state')
  await interactive.setViewportSize({ width: 768, height: 844 })
  await nav.getByRole('button', { name: 'Works', expanded: false }).waitFor()
  assert.equal(await drawer.isVisible(), false)

  await nav.getByRole('link', { name: 'Contact' }).focus()
  await works.hover()
  await nav.getByRole('button', { name: 'Works', expanded: true }).waitFor()
  await interactive.mouse.move(0, 450)
  await nav.getByRole('button', { name: 'Works', expanded: false }).waitFor()

  await interactive.setViewportSize({ width: 767, height: 844 })
  assert.equal(await drawer.getAttribute('aria-expanded'), 'false', 'Returning to mobile starts with a closed drawer')
  await drawer.tap()
  await works.press('Escape')
  assert.ok(await isFocused(drawer))
  await interactive.keyboard.press('Shift+Tab')
  assert.ok(
    await isFocused(nav.getByRole('link', { name: 'Home', exact: true }).first()),
    'Tab skips the closed drawer'
  )
  await interactive.emulateMedia({ reducedMotion: 'reduce' })
  for (const id of ['main-navigation-list', 'nav-works-links']) {
    assert.equal(await interactive.locator(`#${id}`).evaluate((el) => getComputedStyle(el).transitionDuration), '0s')
  }
})
