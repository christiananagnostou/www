import assert from 'node:assert/strict'
import { it } from 'node:test'
import { firefox } from 'playwright-core'
import sharp from 'sharp'

import { startBuiltApp } from './helpers/builtApp.mjs'

const imageDistance = (x, y) => x.reduce((sum, sample, i) => sum + Math.abs(sample - y[i]), 0) / x.length

// Start on Contact so the browser sees the very first frame of the Home entrance.
function observeHomeEntrance() {
  const peak = new Map()
  const fading = new Set()
  const replayed = new Set()

  return new Promise((resolve) => {
    function sample() {
      const panels = [...document.querySelectorAll('#project-layouts, #link-ledger')]
      const links = panels.flatMap((panel) => [...panel.querySelectorAll('a')])
      const visible = links.map((link) => {
        const name = link.getAttribute('aria-label') || link.textContent.trim()
        // Social icons fade via their list; project links also have an individual entrance.
        let opacity = 1
        const boundary = link.closest('nav').parentElement
        for (let node = link; node !== boundary; node = node.parentElement) {
          opacity *= Number(getComputedStyle(node).opacity)
        }
        const previous = peak.get(name) ?? 0
        if (opacity > 0 && opacity < 1) fading.add(name)
        if (opacity < previous - 0.02) replayed.add(name)
        peak.set(name, Math.max(previous, opacity))
        return opacity === 1
      })
      if (
        panels.length === 2 &&
        visible.every(Boolean) &&
        !panels.some((panel) => panel.getAnimations({ subtree: true }).some((a) => a.playState === 'running'))
      ) {
        const cssOpacity = links.filter((link) => /\b(all|opacity)\b/.test(getComputedStyle(link).transitionProperty))
        resolve({
          neverFaded: [...peak.keys()].filter((name) => !fading.has(name)),
          replayed: [...replayed],
          cssOpacity: cssOpacity.map((a) => a.href),
        })
      } else {
        requestAnimationFrame(sample)
      }
    }
    requestAnimationFrame(sample)
  })
}

it('preserves homepage motion after client navigation in Firefox', { timeout: 30_000 }, async (t) => {
  const site = await startBuiltApp()
  t.after(() => site.close())
  const browser = await firefox.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'no-preference' })
  await page.goto(`${site.origin}/contact`)
  await page.waitForFunction(() => window.next?.router?.isReady)

  const [entry] = await Promise.all([
    page.evaluate(observeHomeEntrance),
    page
      .getByRole('navigation', { name: 'Main Navigation' })
      .getByRole('link', { name: 'Home', exact: true })
      .first()
      .click(),
  ])
  await t.test('reveals the project and social links only once', () => {
    assert.deepEqual(entry.replayed, [], 'No link should grow fainter again during its entrance')
    assert.deepEqual(entry.cssOpacity, [], 'Link hover CSS must not take over entrance opacity from Motion')
    assert.deepEqual(entry.neverFaded, [], 'Every link should still participate in the entrance')
  })

  await t.test('explains each project and keeps socials last without JavaScript', async (subtest) => {
    const staticPage = await browser.newPage({ javaScriptEnabled: false })
    subtest.after(() => staticPage.close())
    await staticPage.goto(site.origin)
    const projects = staticPage.getByRole('navigation', { name: 'Selected projects' })
    const links = projects.locator('li a')
    const socials = staticPage.getByRole('navigation', { name: 'Social profiles' })
    const postcard = staticPage.getByRole('region', { name: 'Vanguard brass study' })
    const listen = postcard.getByRole('link', { name: 'Listen to the brass' })
    assert.ok(await listen.isVisible(), 'The original performance is available without JavaScript')
    assert.ok(await postcard.locator('img').isVisible())
    await staticPage.emulateMedia({ reducedMotion: 'reduce' })
    assert.equal(await postcard.getByRole('link').count(), 1)
    assert.equal(
      await postcard.getByRole('link', { name: 'Listen to the brass' }).getAttribute('href'),
      '/postcards/simple-gifts.m4a'
    )
    await staticPage.emulateMedia({ reducedMotion: 'no-preference' })
    assert.equal(await postcard.getByRole('button').count(), 0, 'Do not offer an inert play button')
    const expected = [
      ['CardCapes', 'https://cardcapes.com/', 'I’m making molded frames for trading cards'],
      ['Lift Club', '/work/liftclub', 'Track your lifts and follow friends’ workouts'],
      ['Skillbox', '/work/skillbox', 'Install and update skills for coding agents'],
      ['Jukebox', '/work/jukebox', 'Play your local music library'],
      ['Jukebox iOS', 'https://github.com/christiananagnostou/jukebox-ios', 'Stream your Jellyfin library'],
    ]
    assert.deepEqual(
      await links.evaluateAll((items) =>
        items.map((a) => [
          document.getElementById(a.getAttribute('aria-labelledby')).textContent,
          a.getAttribute('href'),
          document.getElementById(a.getAttribute('aria-describedby')).textContent,
        ])
      ),
      expected
    )
    const marks = await links.evaluateAll((items) =>
      items.map((a) => {
        // A static import adds a content hash between the filename and extension.
        const src = a.querySelector('img')?.getAttribute('src') ?? a.querySelector('use')?.getAttribute('href')
        return src ? src.split('/').pop().split('.')[0] : a.querySelector('svg')?.getAttribute('viewBox')
      })
    )
    assert.deepEqual(marks, ['logo-cardcapes', 'logo-liftclub', '32 30 32 32', 'logo-jukebox', 'logo-jukebox-ios'])
    assert.equal(await projects.locator('img:not([alt=""])').count(), 0, 'The visible name already labels the link')
    assert.equal(await projects.locator('svg:not([aria-hidden="true"])').count(), 0)
    const panelColor = await projects.evaluate((el) =>
      getComputedStyle(el).backgroundColor.match(/\d+/g).slice(0, 3).map(Number)
    )
    // A valid external SVG URL can still point to a missing fragment. Check what actually paints.
    for (const [name, copper] of [
      ['CardCapes', false],
      ['Skillbox', true],
    ]) {
      const glyph = projects.getByRole('link', { name, exact: true }).locator('svg')
      const { data, info } = await sharp(await glyph.screenshot({ scale: 'css' }))
        .removeAlpha()
        .raw()
        .toBuffer({
          resolveWithObject: true,
        })
      for (const corner of [0, info.width - 1, info.width * (info.height - 1), info.width * info.height - 1]) {
        assert.deepEqual([...data.subarray(corner * 3, corner * 3 + 3)], panelColor, `${name} should have no tile`)
      }
      let ink = 0
      for (let i = 0; i < data.length; i += 3) {
        const [r, g, b] = data.subarray(i, i + 3)
        if (r > panelColor[0] + 40 && (copper ? r - g > 25 && g - b > 15 : Math.abs(r - b) < 3)) ink++
      }
      assert.ok(
        ink > 10,
        `${name} should show its ${copper ? 'copper prompt' : 'monochrome symbol'} without JavaScript`
      )
    }
    assert.deepEqual(await socials.getByRole('link').evaluateAll((items) => items.map((a) => a.ariaLabel)), [
      'GitHub',
      'LinkedIn',
      'X',
    ])
    assert.equal((await postcard.innerText()).trim(), '', 'No visible title, duration or player copy')
    assert.deepEqual((await staticPage.locator('main h1, main h2').allTextContents()).slice(0, 4), [
      'Christian Anagnostou',
      'Projects',
      'Photos',
      'Articles',
    ])
    assert.ok(await socials.evaluate((el) => el === el.parentElement.lastElementChild), 'Socials close the homepage')

    for (const [width, textSize] of [
      [320, ''],
      [390, ''],
      [768, ''],
      [1440, ''],
      [320, '200%'],
    ]) {
      await staticPage.setViewportSize({ width, height: 844 })
      await staticPage.evaluate((size) => {
        document.documentElement.style.fontSize = size
      }, textSize)
      const box = await projects.boundingBox()
      const card = await postcard.boundingBox()
      const projectRow = await projects.locator('..').boundingBox()
      const socialBox = await socials.getByRole('list').boundingBox()
      assert.ok(Math.abs(socialBox.x + socialBox.width / 2 - (projectRow.x + projectRow.width / 2)) <= 1)
      if (width > 768) {
        assert.ok(card.x >= box.x + box.width && card.y === box.y && card.height === box.height)
      } else {
        assert.ok(card.y >= box.y + box.height && card.x === box.x && card.width === box.width)
        if (!textSize) assert.ok(card.height <= 194, 'The mobile film stays a compact strip')
      }
      const target = await listen.boundingBox()
      // At fractional document offsets Firefox can report 43.99994 for a 44px box.
      assert.ok(await listen.evaluate((el) => el.offsetWidth >= 44 && el.offsetHeight >= 44))
      const frame = await postcard.evaluate((el) => {
        const bounds = el.getBoundingClientRect(),
          still = el.querySelector('img').getBoundingClientRect()
        return {
          edges: [
            still.left - bounds.left,
            still.top - bounds.top,
            bounds.right - still.right,
            bounds.bottom - still.bottom,
          ],
          fit: [...el.querySelectorAll('img,canvas')].map((media) => getComputedStyle(media).objectFit),
          clipped: getComputedStyle(el).overflow,
        }
      })
      assert.ok(
        frame.edges.every((n) => Math.abs(n) <= 1.1),
        'Both image axes fill the card to its inner border'
      )
      assert.deepEqual(frame.fit, ['cover', 'cover'], 'Neither poster nor canvas should letterbox')
      assert.equal(frame.clipped, 'hidden')
      assert.ok(
        target.x >= card.x &&
          target.y >= card.y &&
          target.x + target.width <= card.x + card.width &&
          target.y + target.height <= card.y + card.height,
        'Controls stay on the picture'
      )
      const rows = await links.evaluateAll((items) =>
        items.map((a) => {
          const name = document.getElementById(a.getAttribute('aria-labelledby')).getBoundingClientRect()
          const purpose = document.getElementById(a.getAttribute('aria-describedby')).getBoundingClientRect()
          return {
            height: a.getBoundingClientRect().height,
            fits: a.scrollWidth <= a.clientWidth + 1,
            stacked: purpose.left === name.left && purpose.top >= name.bottom - 1,
            inline: purpose.left >= name.right && purpose.top < name.bottom,
          }
        })
      )
      assert.ok(
        rows.every((r) => r.height >= 44 && r.fits),
        `Every project fits and has a full tap target at ${width}px / ${textSize || 'default text'}`
      )
      assert.ok(box.x >= 0 && box.x + box.width <= width + 1, 'The section must not widen the page')
      assert.ok(
        rows.every((row) => (width >= 768 ? row.inline : row.stacked)),
        'Descriptions stay paired with their names'
      )
    }
    const directory = projects
      .getByRole('heading', { level: 2, name: 'Projects' })
      .getByRole('link', { name: 'Projects', exact: true })
    assert.equal(await directory.getAttribute('href'), '/projects')
    assert.equal(
      await projects.locator('a[href="/projects"]').count(),
      1,
      'Only the section title links to the directory'
    )
    await directory.focus()
    await staticPage.keyboard.press('Enter')
    await staticPage.waitForURL('**/projects')
    assert.ok(await staticPage.getByRole('heading', { level: 1, name: 'Projects' }).isVisible())
  })

  await t.test('draws the music only in view and synchronizes to the optional performance', async (subtest) => {
    const viewer = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    viewer.setDefaultTimeout(6000)
    subtest.after(() => viewer.close())
    const media = []
    viewer.on('request', (r) => {
      if (r.resourceType() === 'media') media.push(new URL(r.url()).pathname)
    })
    await viewer.goto(site.origin)
    await viewer.waitForFunction(() => window.next?.router?.isReady)
    const card = viewer.getByRole('region', { name: 'Vanguard brass study' }),
      canvas = card.locator('canvas'),
      audio = card.locator('audio')
    const unmute = card.getByRole('button', { name: 'Unmute brass' }),
      pause = card.getByRole('button', { name: 'Pause animation' }),
      play = card.getByRole('button', { name: 'Play animation' })
    await card.scrollIntoViewIfNeeded()
    await card.locator('img').evaluate((img) => img.decode())
    assert.ok(await card.locator('img').evaluate((img) => img.currentSrc.includes('plume')))
    assert.equal(await card.locator('video,iframe').count(), 0, 'The picture is not a movie or an embedded player')
    assert.equal(await card.getByRole('button').count(), 1)
    assert.equal(await canvas.getAttribute('data-ready'), null)
    assert.equal(await audio.getAttribute('src'), null)
    assert.deepEqual(media, [])
    // Exercise recovery on a real media request, before playing the real local file.
    const src = '/postcards/simple-gifts.m4a'
    await viewer.route('**' + src, (route) => route.abort(), { times: 1 })
    await audio.evaluate((el) => {
      el.volume = 0
    })
    await unmute.press('Enter')
    await card.getByRole('button', { name: 'Retry brass audio' }).press('Enter')
    await viewer.waitForFunction(() => document.querySelector('#sound-postcard audio').currentTime > 0.1)
    assert.equal(await audio.evaluate((a) => Math.round(a.duration)), 68)
    assert.ok(media.length && media.every((path) => path === src), 'No movie or third-party recording requests')
    assert.equal(await canvas.getAttribute('data-ready'), null, 'Sound is independent of reduced motion')
    await viewer.emulateMedia({ reducedMotion: 'no-preference' })
    await canvas.waitFor({ state: 'visible' })
    await pause.waitFor()
    assert.ok(await audio.evaluate((a) => a.paused), 'Changing motion preference does not restore sound')
    assert.ok(
      await canvas.evaluate(
        (c) =>
          Math.abs(c.width - c.clientWidth * devicePixelRatio) <= 1 &&
          Math.abs(c.height - c.clientHeight * devicePixelRatio) <= 1
      )
    )
    const changes = () =>
      canvas.evaluate(async (c) => {
        const a = c.toDataURL()
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))
        return a !== c.toDataURL()
      })
    assert.ok(await changes(), 'The canvas paints new frames')
    await unmute.press('Enter')
    await card.getByRole('button', { name: 'Mute brass' }).waitFor()
    // Emulate a browser that rounds its media clock for privacy. Holding the reported
    // timestamp between updates must not hold the picture still between display frames.
    const flows = await card.evaluate(async (el) => {
      const a = el.querySelector('audio'),
        c = el.querySelector('canvas'),
        reported = a.currentTime
      Object.defineProperty(a, 'currentTime', { configurable: true, get: () => reported })
      try {
        const frames = new Set()
        for (let i = 0; i < 5; i++) {
          await new Promise(requestAnimationFrame)
          frames.add(c.toDataURL())
        }
        return frames.size > 1
      } finally {
        delete a.currentTime
      }
    })
    assert.ok(flows, 'Each display frame may advance even while the reported audio time is held')
    // A free-running timer would also produce different frames. Returning to the same musical
    // instant must recover its engraving, not just *some* moving pixels.
    const onNote = (seconds) =>
      card.evaluate(async (el, noteTime) => {
        const a = el.querySelector('audio'),
          c = el.querySelector('canvas'),
          probe = document.createElement('canvas')
        a.playbackRate = 0.5
        const settled = new Promise((resolve) => a.addEventListener('seeked', resolve, { once: true }))
        a.currentTime = noteTime
        await settled
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        probe.width = 48
        probe.height = 48
        const pen = probe.getContext('2d')
        pen.drawImage(c, 0, 0, 48, 48)
        return Array.from(pen.getImageData(0, 0, 48, 48).data.filter((_, i) => i % 4 === 0))
      }, seconds)
    const rim = await onNote(19),
      plume = await onNote(44),
      again = await onNote(19)
    const different = imageDistance(rim, plume)
    assert.ok(different > 4 && imageDistance(rim, again) < different * 0.4, 'The music playhead owns the picture')
    await audio.evaluate((a) => {
      a.currentTime = a.duration - 0.15
    })
    await viewer.waitForFunction(() => {
      const a = document.querySelector('#sound-postcard audio')
      return !a.paused && a.currentTime < 2
    })
    await card.getByRole('button', { name: 'Mute brass' }).press('Space')
    assert.ok(await changes(), 'Muting does not freeze the drawing')
    await viewer.setViewportSize({ width: 390, height: 380 })
    const leave = async () => {
      await viewer.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
      await viewer.waitForFunction(() => document.getElementById('sound-postcard').getBoundingClientRect().bottom <= 0)
    }
    await leave()
    await play.waitFor({ state: 'attached' })
    assert.ok(!(await changes()), 'No drawing offscreen')
    await card.scrollIntoViewIfNeeded()
    await pause.press('Space')
    assert.ok(!(await changes()), 'Manual pause freezes the pixels')
    await leave()
    await card.scrollIntoViewIfNeeded()
    assert.ok(await play.isVisible(), 'An explicit pause survives reentry')
    await play.press('Enter')
    await unmute.press('Enter')
    await card.getByRole('button', { name: 'Mute brass' }).waitFor()
    const track = await audio.elementHandle()
    await viewer.setViewportSize({ width: 1280, height: 800 })
    await viewer
      .getByRole('navigation', { name: 'Main Navigation' })
      .getByRole('link', { name: 'Contact' })
      .first()
      .click()
    await card.waitFor({ state: 'detached' })
    assert.ok(await track.evaluate((a) => a.paused), 'Leaving Home stops the performance')
  })

  await t.test('morphs on the same writing line and returns to print without overlapping it', async () => {
    const name = page.getByRole('button', { name: 'Christian Anagnostou', exact: true })
    await page.evaluate(() => document.fonts.ready.then(() => true))
    const bounds = await name.boundingBox()
    const print = await name.locator('.print').boundingBox()
    await name.hover()
    // The first lowercase o marks the writing line without an ascender or descender.
    const drawing = await page.waitForFunction(() => {
      const o = document.querySelectorAll('h1 rect')[14]
      if (o?.getAnimations().some((a) => a.transitionProperty === 'clip-path')) return o
    })
    const frames = await drawing.evaluate((letter) => {
      const moves = letter.parentNode.getAnimations({ subtree: true })
      moves.forEach((a) => a.pause())
      const outline = document.createElementNS(letter.namespaceURI, 'path')
      letter.ownerSVGElement.append(outline)
      const samples = [0, 0.5, 1].map((progress) => {
        for (const a of moves) {
          const { delay, duration } = a.effect.getTiming()
          a.currentTime = delay + progress * duration
        }
        const shape = getComputedStyle(letter).clipPath
        outline.setAttribute('d', shape.split('"')[1])
        const { y, height } = outline.getBBox()
        const center = new DOMPoint(0, y + height / 2).matrixTransform(letter.getScreenCTM()).y
        return { shape, center }
      })
      outline.remove()
      return samples
    })
    assert.equal(new Set(frames.map((f) => f.shape)).size, 3, 'Midway the letter must be a third shape')
    for (const { center } of [frames[0], frames[2]]) {
      assert.ok(Math.abs(center - (print.y + print.height / 2)) < 3, 'Both outlines should meet the printed text')
    }
    assert.deepEqual(await name.boundingBox(), bounds, 'The name must not shift the bio')

    const layers = () =>
      name.evaluate((button) => ({
        ink: getComputedStyle(button.querySelector('svg')).visibility,
        print: getComputedStyle(button.querySelector('.print')).opacity,
      }))
    const finishMorph = () =>
      name.evaluate((button) => button.getAnimations({ subtree: true }).forEach((a) => a.finish()))
    await finishMorph()
    await page.mouse.move(0, 0)
    await name.evaluate(async (button) => {
      const transitions = button.getAnimations({ subtree: true })
      const morph = transitions.find((a) => a.transitionProperty === 'clip-path')
      if (!morph) throw new Error('Pointer exit did not start a reverse morph')
      transitions.forEach((a) => a.pause())
      await Promise.all(transitions.map((a) => a.ready))
      const halfway = morph.effect.getTiming().duration / 2
      transitions.forEach((a) => (a.currentTime = halfway))
    })
    const onlyInk = { ink: 'visible', print: '0' }
    assert.deepEqual(await layers(), onlyInk, 'The printed name must stay hidden during the return')
    await name.hover()
    await finishMorph()
    assert.deepEqual(await layers(), onlyInk, 'Re-entering mid-return must keep the signature visible alone')
    await page.mouse.move(0, 0)
    await name.locator('svg').waitFor({ state: 'hidden' })
    assert.deepEqual(await layers(), { ink: 'hidden', print: '1' }, 'The native name must take over at rest')
  })

  await t.test('keeps the name and signature on the bio type scale after rotation', async (subtest) => {
    const phone = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } })
    subtest.after(() => phone.close())
    await phone.goto(site.origin)
    await phone.waitForFunction(() => window.next?.router?.isReady)
    await phone.evaluate(() => document.fonts.ready.then(() => true))
    const name = phone.getByRole('button', { name: 'Christian Anagnostou', exact: true })
    await name.focus()
    await name.locator('svg[data-ready]').waitFor({ state: 'attached' })

    const measure = async () => {
      return name.evaluate((button) => {
        const print = button.querySelector('.print')
        const text = getComputedStyle(print)
        const copy = getComputedStyle(button.closest('section').querySelector('p'))
        const svg = button.querySelector('svg')
        const size = parseFloat(text.fontSize)
        return {
          size,
          ink: svg.getScreenCTM().a,
          sameType: text.fontSize === copy.fontSize && text.fontWeight === copy.fontWeight,
          // The printed SVG contours are in 200 units/em. A different weight also has a different advance.
          advanceError: Math.abs(print.getBoundingClientRect().width - (svg.viewBox.baseVal.width / 200) * size),
        }
      })
    }
    const portrait = await measure()
    await phone.setViewportSize({ width: 844, height: 390 })
    const landscape = await measure()
    assert.deepEqual(landscape, portrait, 'Rotation alone should not change the type or the artwork')

    await phone.evaluate(() => {
      const root = document.documentElement
      root.style.fontSize = `${parseFloat(getComputedStyle(root).fontSize) * 1.25}px`
    })
    const larger = await measure()
    for (const state of [portrait, landscape, larger]) {
      assert.ok(state.sameType, 'The printed name must match both the size and weight of the bio')
      assert.ok(state.advanceError < 1, 'The outlines must match the advance of the real printed name')
    }
    assert.ok(Math.abs(larger.size / landscape.size - 1.25) < 0.01, 'Text should follow the reader font size')
    assert.ok(Math.abs(larger.ink / landscape.ink - 1.25) < 0.01, 'The signature should scale with the text')
  })

  await t.test('blends prints while dragging and settles on a whole photograph after release', async () => {
    await page.reload()
    const gallery = page.getByRole('link', { name: 'Photos', exact: true })
    const tile = gallery.locator('..')
    await tile
      .locator('img')
      .first()
      .evaluate((img) => img.decode())
    // A white print makes a seam visible regardless of which photograph is featured.
    await tile.evaluate((el) => el.setAttribute('data-corner-test', ''))
    await page.addStyleTag({ content: '[data-corner-test] img { filter: brightness(0) invert(1) }' })
    const checkCorner = async () => {
      const corner = await sharp(await tile.screenshot({ scale: 'css' }))
        .extract({ left: 0, top: 0, width: 16, height: 16 })
        .removeAlpha()
        .greyscale()
        .raw()
        .toBuffer()
      const rim = corner.filter((_, i) => i % 16 < 9 && Math.floor(i / 16) < 9)
      assert.ok(Math.max(...rim) <= corner[15 * 16 + 15] + 5, 'The curved rim must not outshine the shaded print')
    }
    await checkCorner()
    const frame = await gallery.boundingBox()
    const sample = async () => {
      const { data, info } = await sharp(await gallery.screenshot({ scale: 'css' }))
        .removeAlpha()
        .greyscale()
        .raw()
        .toBuffer({ resolveWithObject: true })
      // Eight pixels cover two ink cells. Average the patch so dot phase and DPR don't pick the result.
      return [0.25, 0.5, 0.75].map((x) => {
        const left = Math.floor(info.width * x) - 4
        const top = Math.floor(info.height * 0.6)
        const patch = Array.from(
          { length: 64 },
          (_, i) => data[(top + Math.floor(i / 8)) * info.width + left + (i % 8)]
        )
        return { mean: patch.reduce((a, b) => a + b) / patch.length, contrast: Math.max(...patch) - Math.min(...patch) }
      })
    }
    const white = await sample()
    await page.addStyleTag({ content: '[data-corner-test] [data-print="0"] img { filter: brightness(0) }' })
    const black = await sample()
    const x = frame.x + frame.width * 0.8
    const y = frame.y + frame.height * 0.36
    const half = x - frame.width * 0.5
    const holdDrag = async (from, to) => {
      await page.mouse.move(from, y)
      await page.mouse.down()
      await page.mouse.move(to, y, { steps: 8 })
    }
    const release = async () => {
      await page.mouse.up()
      await page.waitForFunction(
        () => {
          const el = document.querySelector('[data-stop]').closest('[tabindex="-1"]')
          const slide = el.scrollLeft / el.clientWidth
          return Math.abs(slide - Math.round(slide)) < 0.005
        },
        undefined,
        { timeout: 3000 }
      )
    }
    await holdDrag(x, half)
    const second = gallery.locator('[data-print="1"][data-ready="true"]')
    await second.waitFor({ state: 'attached' })
    const halfPrint = await sample()
    const [left, middle, right] = halfPrint.map(
      ({ mean }, i) => (mean - black[i].mean) / (white[i].mean - black[i].mean)
    )
    assert.ok(
      left > 0.04 && middle > left + 0.12 && right > middle + 0.12 && right < 0.98,
      `Both prints must contribute across the transition, not meet at a cut: ${[left, middle, right]}`
    )
    assert.ok(halfPrint[1].contrast > 15, 'The midpoint should retain ink dots, not just a uniform crossfade')
    const rail = gallery.locator('[tabindex="-1"]')
    const position = () => rail.evaluate((el) => el.scrollLeft / el.clientWidth)
    const marker = () =>
      tile.getByRole('group').evaluate((el) => {
        const ink = getComputedStyle(el, '::after')
        return {
          position: parseFloat(ink.translate) / parseFloat(getComputedStyle(el).getPropertyValue('--dot-step')),
          stretch: parseFloat(ink.scale),
        }
      })
    assert.ok(Math.abs((await position()) - 0.5) < 0.02, 'The held drag should track the pointer halfway')
    const between = await marker()
    assert.ok(Math.abs(between.position - (await position())) < 0.025 && between.stretch > 1.1)
    assert.equal(await rail.evaluate((el) => getComputedStyle(el).overscrollBehaviorX), 'none')
    await page.addStyleTag({ content: '[data-corner-test] [data-print="0"] img { filter: brightness(0) invert(1) }' })
    await checkCorner()
    await page.mouse.move(x - frame.width * 0.58, y)
    await release()
    const landed = await marker()
    assert.ok(Math.abs(landed.position - 1) < 0.02 && Math.abs(landed.stretch - 1) < 0.02)
    await holdDrag(half, x)
    assert.ok(Math.abs((await position()) - 0.5) < 0.02, 'The same blend should be reachable in reverse')
    // Either neighbor may win the exact tie, but the blend must not remain at rest.
    await release()
    assert.equal(new URL(page.url()).pathname, '/')
  })

  await t.test('opens photography only after releasing a full pull at the end of the reel', async () => {
    const gallery = page.getByRole('link', { name: 'Photos', exact: true })
    const icon = gallery.locator('svg')
    await page.getByRole('button', { name: 'Show B&W Baseball' }).click()
    await page.waitForFunction(() => {
      const rail = document.querySelector('[data-stop]').closest('[tabindex="-1"]')
      return Math.abs(rail.scrollWidth - rail.clientWidth - rail.scrollLeft) <= 1
    })
    const box = await gallery.boundingBox()
    const x = box.x + box.width * 0.8
    const y = box.y + box.height * 0.4
    for (const distance of [82, 184]) {
      let approach = 0
      if (distance === 184) {
        await page.getByRole('button', { name: 'Show Adobe B&W' }).click()
        const rail = gallery.locator('[tabindex="-1"]')
        await page.waitForFunction(() => {
          const r = document.querySelector('[data-stop]').closest('[tabindex="-1"]')
          return Math.abs(r.scrollLeft - 2 * r.clientWidth) < 2
        })
        approach = await rail.evaluate((r) => r.scrollWidth - r.clientWidth - r.scrollLeft)
        assert.ok(approach > 0 && approach < box.width / 2, 'Leave room to continue pulling in the same drag')
      }
      await page.mouse.move(x, y)
      await page.mouse.down()
      if (approach) {
        await page.mouse.move(x - approach / 2, y, { steps: 6 })
        const dot = await gallery
          .locator('..')
          .getByRole('group')
          .evaluate(
            (el) =>
              parseFloat(getComputedStyle(el, '::after').translate) /
              parseFloat(getComputedStyle(el).getPropertyValue('--dot-step'))
          )
        assert.ok(Math.abs(dot - 2.5) < 0.03, 'The dot tracks the shorter final transition')
        assert.equal(await icon.getAttribute('data-pull'), null, 'Finish revealing Baseball before showing the arrow')
      }
      await page.mouse.move(x - approach - distance, y, { steps: 12 })
      const remainingArc = await icon
        .locator('[pathLength]')
        .evaluate((circle) => parseFloat(getComputedStyle(circle).strokeDashoffset))
      if (distance === 82) {
        assert.ok(remainingArc > 0.5 && remainingArc < 0.6, 'The old trigger should now fill less than half the ring')
      } else {
        assert.equal(remainingArc, 0, 'The full 360° ring must be visible before navigation')
        const colorDurations = () =>
          icon.evaluate((svg) =>
            [
              [svg.querySelector('circle'), 'fill'],
              [svg.querySelector('path'), 'stroke'],
            ].map(([part, color]) => {
              const style = getComputedStyle(part)
              const i = style.transitionProperty.split(', ').indexOf(color)
              return i < 0 ? 0 : parseFloat(style.transitionDuration.split(', ')[i])
            })
          )
        assert.ok(
          (await colorDurations()).every((s) => s >= 0.16 && s <= 0.3),
          'The ready colors ease in'
        )
        const ready = await icon.boundingBox()
        await page.mouse.move(x - approach - distance - 40, y, { steps: 4 })
        const give = ready.x - (await icon.boundingBox()).x
        assert.ok(give > 1 && give < 8, 'The marker should still yield a few pixels under tension after 100%')
        await page.emulateMedia({ reducedMotion: 'reduce' })
        assert.deepEqual(await colorDurations(), [0, 0], 'Reduced motion shows the ready colors immediately')
      }
      assert.equal(new URL(page.url()).pathname, '/')
      await page.mouse.up()
      if (distance === 82) assert.equal(await icon.getAttribute('data-pull'), null)
    }
    await page.waitForURL('**/art')
  })

  await t.test('selects each full-frame phone print by tapping its compact dot', async (test) => {
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true })
    test.after(() => phone.close())
    await phone.goto(site.origin)
    const gallery = phone.getByRole('link', { name: 'Photos', exact: true })
    await gallery.scrollIntoViewIfNeeded()
    const frame = await gallery.boundingBox()
    const arrow = await gallery.locator('svg').boundingBox()
    assert.ok(arrow.x + arrow.width <= frame.x + frame.width + 1, 'The hidden arrow must rest inside the frame')
    assert.ok(
      await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'The reel must not widen the page'
    )
    const dots = await phone.getByRole('group', { name: 'Choose a photograph' }).evaluate((group) => {
      const { left, bottom } = group.getBoundingClientRect()
      return Array.from(group.children, (button) => {
        const ink = getComputedStyle(button, '::before')
        return {
          x: left + parseFloat(ink.left),
          y: bottom - parseFloat(ink.bottom) - parseFloat(ink.height) / 2,
          width: button.clientWidth,
          height: button.clientHeight,
        }
      })
    })
    assert.ok(
      dots.every((dot) => dot.width >= 24 && dot.height >= 44),
      'Keep the touch targets full size'
    )
    assert.ok(dots[1].x - dots[0].x < dots[0].width, 'The visible dots should sit closer than the touch targets')
    const titles = ['Stair Shadow', 'Satellite', 'Adobe B&W', 'B&W Baseball']
    for (const [index, title] of titles.entries()) {
      const button = phone.getByRole('button', { name: `Show ${title}` })
      await phone.touchscreen.tap(dots[index].x, dots[index].y)
      await phone.waitForFunction((i) => {
        const image = document.querySelector(`[data-print="${i}"][data-ready="true"]`)
        const rail = document.querySelector('[data-stop]').closest('[tabindex="-1"]')
        return (
          image && Math.abs(rail.scrollLeft - Math.min(i * rail.clientWidth, rail.scrollWidth - rail.clientWidth)) < 2
        )
      }, index)
      await button.and(phone.locator('[aria-current="true"]')).waitFor()
      const image = gallery.locator(`[data-print="${index}"] > picture img`)
      await image.evaluate((img) => img.decode())
      assert.deepEqual(await image.boundingBox(), frame, 'Each settled print should cover the same full frame')
    }
  })

  await t.test('keeps workout ink off the right frame without moving the final card', async (test) => {
    const phone = await browser.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3 })
    test.after(() => phone.close())
    await phone.route('**/_next/data/**/index.json', async (route) => {
      const recent = Array.from({ length: 5 }, (_, i) => ({
        id: String(i),
        category: 'swim',
        startedAt: '2025-04-01',
        distanceRank: null,
        metrics: [],
      }))
      const fitnessActivities = { recent, totalCounts: { swim: 5, run: 0, cycle: 0, indoorCycle: 0 } }
      await route.fulfill({ json: { pageProps: { posts: [], fitnessActivities }, __N_SSG: true } })
    })
    await phone.goto(`${site.origin}/contact`)
    await phone.waitForFunction(() => window.next?.router?.isReady)
    await phone.evaluate(() => window.next.router.push('/'))
    const panel = phone.getByRole('region', { name: 'Fitness' })
    const list = panel.getByRole('list', { name: 'Recent activities' })
    await list.scrollIntoViewIfNeeded()
    await phone.waitForFunction(
      () => getComputedStyle(document.getElementById('training-title').closest('section')).opacity === '1'
    )
    await list.evaluate((el) => {
      const card = el.children[2]
      card.replaceChildren()
      card.style.cssText = 'align-self:stretch;background:linear-gradient(transparent 50%, white 50%)'
      // Exercise WebKit's fractional-pixel failure even in the Firefox CI job.
      el.nextElementSibling.style.clipPath = 'inset(0 1px 0 0)'
      const { x, width } = card.getBoundingClientRect()
      el.scrollLeft += x + width / 2 - el.getBoundingClientRect().right
    })
    const { data, info } = await sharp(await list.screenshot())
      .removeAlpha()
      .greyscale()
      .raw()
      .toBuffer({ resolveWithObject: true })
    const pixel = (y, fromRight) => data[(Math.floor(info.height * y) + 1) * info.width - fromRight]
    const contrast = (fromRight) => Math.abs(pixel(0.75, fromRight) - pixel(0.25, fromRight))
    assert.ok(contrast(12) > 10, 'The test card should be visible just inside the fade')
    assert.ok(contrast(2) <= 1 && contrast(3) <= 1, 'No ink should reach the inside edge of the frame')
    await list.evaluate((el) => {
      el.scrollLeft = el.scrollWidth
    })
    const last = await panel.getByRole('link', { name: 'See All Activities' }).boundingBox()
    const filters = await panel.getByRole('group', { name: 'Filter training by sport' }).boundingBox()
    assert.ok(Math.abs(last.x + last.width - filters.x - filters.width) <= 1, 'Align the last card with the filters')
  })
})
