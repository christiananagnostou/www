import assert from 'node:assert/strict'
import { it } from 'node:test'
import { firefox } from 'playwright-core'

import { startBuiltApp } from './helpers/builtApp.mjs'

const isFocused = (locator) => locator.evaluate((el) => el === document.activeElement)
const drawerToggle = (page) => page.getByRole('button', { name: 'Toggle navigation menu' })
const bodyColor = 'rgb(214, 214, 214)'
const mutedColor = 'rgb(168, 168, 168)'
const strongColor = 'rgb(237, 237, 237)'
const textColor = (page, selector) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => getComputedStyle(el).color)
async function assertHeadingColors(page, path) {
  const colors = await page
    .locator('main h1, main h1 + p')
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).color))
  assert.deepEqual(colors, [strongColor, mutedColor], path)
}

it('preserves no-JS styles and keyboard navigation across breakpoints', async (t) => {
  const site = await startBuiltApp()
  t.after(() => site.close())
  const browser = await firefox.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })

  await t.test('shares body and summary sizes across pages, rotation, and larger text', async () => {
    const size = (selector) =>
      page
        .locator(selector)
        .first()
        .evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
    await page.goto(site.origin)
    const body = await size('main')
    const summary = await size('#project-layouts [id^="about-"]')
    const intro = await size('main h1 + p')
    assert.ok(summary < intro && intro < body, 'The homepage sits between summaries and reading text')
    assert.equal(await size('#project-layouts h2'), intro)
    assert.equal(await size('#project-layouts [id^="project-"]'), intro)
    assert.equal(await size('main a[href^="/article/"] p'), intro)
    assert.equal(await size('main a[href^="/article/"] p + p'), summary, 'The article excerpt uses the same size')
    assert.equal(await textColor(page, 'main h1 + p'), mutedColor)
    assert.equal(await textColor(page, 'main h1 + p a'), strongColor)
    assert.equal(await size('main h1 + p a'), intro, 'Inline links stand out through contrast, not size')
    for (const [path, excerpt] of [
      ['/articles', 'p.summary'],
      ['/bookmarklets', 'p.summary'],
      ['/projects', 'li a[href^="/work/"] p'],
    ]) {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(site.origin + path)
      await assertHeadingColors(page, path)
      const sizes = () =>
        page
          .locator(`main h1 + p, main ${excerpt}`)
          .evaluateAll((items) => items.map((el) => parseFloat(getComputedStyle(el).fontSize)))
      const portrait = await sizes()
      assert.ok(portrait.length >= 2, `Checked the intro and item descriptions on ${path}`)
      assert.equal(portrait[0], body, `The ${path} intro stays at body size`)
      assert.ok(
        portrait.slice(1).every((value) => value === summary),
        `Shared summary size on ${path}`
      )
      await page.setViewportSize({ width: 844, height: 390 })
      assert.deepEqual(await sizes(), portrait, `Rotation should not change the type scale on ${path}`)

      await page.evaluate(() => {
        const root = document.documentElement
        root.style.fontSize = `${parseFloat(getComputedStyle(root).fontSize) * 1.25}px`
      })
      const larger = await sizes()
      assert.ok(
        larger.every((value, i) => Math.abs(value / portrait[i] - 1.25) < 0.01),
        `Larger text on ${path}`
      )
    }
    await page.goto(site.origin + '/article/leading-with-agents')
    assert.equal(await size('main article p'), body, 'Reading prose must not shrink again on small screens')
    assert.equal(await textColor(page, 'main article p'), bodyColor, 'Reading prose stays body text')
    await page.goto(site.origin + '/contact')
    await assertHeadingColors(page, '/contact')
    assert.equal(await size('main h1 + p'), body)
    assert.ok((await size('input[type="email"]')) >= 16, 'iPhone should not zoom to focus a small text field')

    await page.setViewportSize({ width: 390, height: 844 })
    for (const path of ['/', '/fitness', '/work/imgpress', '/article/optimizing-nextjs-middleware']) {
      await page.goto(site.origin + path)
      if (path === '/fitness') await assertHeadingColors(page, path)
      const overflow = await page.evaluate(() => {
        const root = document.documentElement
        root.style.fontSize = `${2 * parseFloat(getComputedStyle(root).fontSize)}px`
        return root.scrollWidth - root.clientWidth
      })
      assert.ok(overflow <= 1, `The whole ${path} page should still fit at 200% text size`)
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

  await t.test('keeps links inline in article lists, separate from the table of contents', async () => {
    await page.goto(site.origin + '/article/wield-the-keyboard')
    const links = page.locator('article > :is(ul, ol) a')
    assert.ok((await links.count()) > 0)
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      const inline = await links.evaluateAll((items) => items.every((a) => getComputedStyle(a).display === 'inline'))
      assert.ok(inline, `List links should flow with the sentence at ${width}px`)
      assert.equal(await page.locator('article nav').isVisible(), width === 1440)
    }
  })

  await t.test('mutes the privacy and photography subtitles without dimming photo captions', async () => {
    for (const path of ['/privacy', '/art']) {
      await page.goto(site.origin + path)
      await assertHeadingColors(page, path)
    }
    assert.equal(await textColor(page, '.title-date .date'), strongColor, 'Photo dates use the overlay foreground')
  })

  await t.test('uses the same display size for split and full-width project heroes', async () => {
    await page.setViewportSize({ width: 1440, height: 900 })
    for (const slug of ['knip-html-reporter', 'liftclub', 'jukebox', 'imgpress']) {
      await page.goto(`${site.origin}/work/${slug}`)
      assert.equal(await page.locator('main h1').evaluate((el) => getComputedStyle(el).fontSize), '60px', slug)
      if (slug === 'liftclub')
        assert.equal(await textColor(page, 'main header p'), bodyColor, 'The project hero stays body text')
    }
  })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`${site.origin}/projects`)
  const heading = page.getByRole('heading', { name: 'Projects', exact: true })
  const family = await heading.evaluate((el) => getComputedStyle(el).fontFamily.replaceAll(/["']/g, '').split(/,\s*/))
  assert.deepEqual(family, ['Inter', 'Inter Fallback', 'system-ui', 'sans-serif'])

  await page.goto(`${site.origin}/lab`)
  await assertHeadingColors(page, '/lab')
  const resonance = page.getByRole('region', { name: 'Resonance' })
  assert.ok(await resonance.isVisible())
  assert.equal(await resonance.locator('button, canvas').count(), 0, 'No unusable instrument controls without JS')
  const zoomSize = await page.getByText('Zoom:', { exact: true }).evaluate((el) => getComputedStyle(el).fontSize)
  const sidebarSizes = await page
    .locator('div:has(> .gantt-title) > button')
    .evaluateAll((buttons) => [
      ...new Set(buttons.map((button) => getComputedStyle(button.lastElementChild ?? button).fontSize)),
    ])
  assert.deepEqual(sidebarSizes, [zoomSize], 'Gantt task names and the date shortcut use the secondary control size')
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

  const interactive = await browser.newPage({ hasTouch: true, timezoneId: 'America/Los_Angeles' })
  await t.test('fits diagram captions and maps calendar input to the enlarged grid', async () => {
    const errors = []
    interactive.on('pageerror', (error) => errors.push(error.message))
    // Deliberately disagree with both the static build date and UTC's calendar day.
    await interactive.clock.install({ time: new Date('2025-01-01T00:15:00Z') })
    await interactive.setViewportSize({ width: 1440, height: 900 })
    await interactive.goto(`${site.origin}/lab`)
    await interactive.waitForFunction(() => window.next?.router?.isReady)
    await interactive.getByRole('button', { name: 'Tue, Dec 31' }).waitFor()
    await interactive.getByText('PST', { exact: true }).waitFor()
    assert.equal(await interactive.locator('[data-today]').textContent(), '31')
    assert.deepEqual(errors, [], 'Switch from the static UTC clock without rebuilding the page')
    const hour = interactive.locator('[data-hour="10"]')
    const addEvent = async (x = 5) => {
      const height = await hour.evaluate((el) => el.getBoundingClientRect().height)
      await hour.click({ position: { x, y: height * 0.32 } })
    }
    const range = '10:15 AM – 10:30 AM'
    const events = interactive.getByRole('button', { name: range, exact: true })
    const detail = interactive.getByText(range, { exact: true })
    const visibleParts = () =>
      events.first().evaluate(async (button) => {
        await Promise.all(button.parentElement.getAnimations().map((animation) => animation.finished))
        const label = button.firstElementChild
        const box = label.getBoundingClientRect()
        return [...label.children]
          .filter((part) => {
            const ink = part.getBoundingClientRect()
            return ink.top >= box.top - 1 && ink.bottom <= box.bottom + 1 && ink.right <= box.right + 1
          })
          .map((part) => part.textContent)
      })
    await addEvent(160)
    await addEvent()
    await events.nth(1).waitFor()
    assert.deepEqual(await visibleParts(), ['10:15', '–10:30 AM'], 'Overlapping short events fit on one line')
    await interactive.setViewportSize({ width: 320, height: 800 })
    await interactive.evaluate(() => {
      const root = document.documentElement
      root.style.fontSize = `${2 * parseFloat(getComputedStyle(root).fontSize)}px`
    })
    assert.deepEqual(await visibleParts(), ['10:15'], 'A narrow card shows the start without a trailing dash')
    await events.first().focus()
    await detail.waitFor()
    await events.first().press('Shift+Tab')
    await detail.waitFor({ state: 'hidden' })
    await events.first().tap()
    await detail.waitFor()
    assert.ok(
      await events
        .first()
        .locator('span > span')
        .first()
        .evaluate((start) => start.scrollWidth <= start.clientWidth + 1),
      'Selecting the event leaves its start legible beside the delete control'
    )
    await events.first().tap()
    await detail.waitFor({ state: 'hidden' })
    await events.first().press('Enter')
    await events.first().press('Tab')
    const remove = interactive.getByRole('button', { name: 'Delete event' })
    assert.ok(await isFocused(remove))
    await remove.press('Enter')
    await events.nth(1).waitFor({ state: 'detached' })
    await detail.waitFor({ state: 'hidden' })
    await addEvent()
    await events.nth(1).waitFor() // Hit testing still maps to the same 15-minute slot at 200%.
    const ticks = await interactive
      .getByRole('button', { name: 'Gas pedal' })
      .evaluate((pedal) =>
        [...pedal.parentElement.querySelectorAll('span')]
          .filter((n) => /^\d+$/.test(n.textContent) && n.getClientRects().length)
          .map((n) => ({ value: n.textContent, ...n.getBoundingClientRect().toJSON() }))
      )
    assert.equal(ticks[0].value, '0')
    assert.equal(ticks.at(-1).value, '220')
    for (const [i, a] of ticks.entries()) {
      for (const b of ticks.slice(i + 1)) {
        assert.ok(
          a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom,
          `Dial numbers ${a.value} and ${b.value} must not overlap`
        )
      }
    }
  })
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
