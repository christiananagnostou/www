import type { DistanceRank } from '../../lib/fitness/home'

const medals = {
  1: { fill: '#e8bd55', label: 'Farthest', numeral: 'M8.3 10.5 10.5 9v7' },
  2: { fill: '#c3cbd4', label: 'Second-farthest', numeral: 'M7.9 10.8a2.15 2.15 0 1 1 3.7 1.7L7.8 16h4.5' },
  3: { fill: '#cf9168', label: 'Third-farthest', numeral: 'M8 9h4l-2.6 2.9c3.9-.7 3.8 4.2.5 4.2-1 0-1.7-.4-2.2-1' },
}

export default function DistanceMedal({ rank, sport }: { rank: DistanceRank; sport: string }) {
  const { fill, label, numeral } = medals[rank]
  const description = `${label} ${sport}`

  return (
    <svg role="img" aria-label={description} width="20" height="20" viewBox="0 0 20 20" fill={fill}>
      <title>{description}</title>
      <path d="M2.8.5h5.6l2.9 5H5.7z" opacity=".55" />
      <path d="M11.6.5h5.6l-2.9 5H8.7z" />
      <circle cx="10" cy="12.5" r="7.5" stroke="var(--dark-bg)" />
      <path d="M3 12.5a7 7 0 0 1 12-4.9L5.1 17.5A7 7 0 0 1 3 12.5" fill="#ffffff" opacity=".25" />
      <circle cx="10" cy="12.5" r="5.7" fill="none" stroke="#000000" strokeOpacity=".23" strokeWidth=".7" />
      <path
        d={numeral}
        fill="none"
        stroke="var(--dark-bg)"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
