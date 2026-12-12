// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { expect, it } from 'vitest'

import DistanceMedal from './DistanceMedal'

it.each([
  [1, 'Farthest', '#e8bd55'],
  [2, 'Second-farthest', '#c3cbd4'],
  [3, 'Third-farthest', '#cf9168'],
] as const)('identifies rank %i with a number, a color and an accessible name', (rank, label, color) => {
  const { getByRole } = render(<DistanceMedal rank={rank} sport="swim" />)
  const medal = getByRole('img', { name: `${label} swim` })
  expect(medal.getAttribute('fill')).toBe(color)
  expect(medal.querySelector('text')?.textContent).toBe(String(rank))
})
