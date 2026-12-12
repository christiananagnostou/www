// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://www.ebay.com/mye/myebay/purchase"}
import { fireEvent } from '@testing-library/dom'
import '../../public/scripts/baytally.js'
import { afterEach, expect, it, vi } from 'vitest'

// JSDOM does not implement the native dialog lifecycle. Keyboard behavior is checked in browsers.
vi.hoisted(() => {
  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) {
      this.open = true
    },
    close(this: HTMLDialogElement) {
      this.open = false
    },
  })
})

declare global {
  interface Window {
    BayTally: () => void
  }
}
const run = window.BayTally
const el = (name: string) => document.getElementById('ebay-ph-' + name)!
const card = (id: number, title: string, price: string) => `<div class="m-ph-card">
  <a class="nav-link" href="/itm/${id}">${title}</a>
  <div class="container-item-col__info-item-info-additionalPrice">${price}</div>
</div>`

afterEach(() => {
  el('overlay')?.dispatchEvent(new Event('cancel', { cancelable: true }))
  localStorage.clear()
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

it('keeps distinct entries across pages, filters totals and renders literal text', () => {
  document.body.innerHTML = card(1, 'Bike &amp; gear', 'US $1,200.10') + card(2, 'Ball', 'CA $15')
  run()
  el('capture-now').click()
  expect(el('count').textContent).toContain('2 items')
  expect(el('total').textContent).toContain('1,200.10')
  el('close').click()
  document.body.innerHTML = card(3, 'Helmet', '$2.90')
  run()
  expect(el('total').textContent).toContain('1,203.00')
  fireEvent.input(el('search'), { target: { value: 'gear' } })
  expect(el('visible-total').textContent).toContain('1,200.10')
  fireEvent.input(el('search'), { target: { value: '<strong>abc</strong>' } })
  expect(el('list').textContent).toContain('<strong>abc</strong>')
  expect(el('list').querySelector('strong')).toBeNull()
})

it('captures replaced content without observing its own rerender or undoing Clear', async () => {
  vi.useFakeTimers()
  run()
  document.body.insertAdjacentHTML('afterbegin', card(1, 'Ball', '$3'))
  await vi.advanceTimersByTimeAsync(300)
  expect(el('count').textContent).toContain('1 item')
  expect(vi.getTimerCount()).toBe(0)
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  el('clear').click()
  document.body.append(document.createElement('div'))
  await vi.advanceTimersByTimeAsync(300)
  expect(el('count').textContent).toContain('0 item')
  expect(localStorage.getItem('ebay-ph:v1:items')).toBeNull()
  el('capture-now').click()
  expect(el('count').textContent).toContain('1 item')
})
