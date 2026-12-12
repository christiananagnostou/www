import type { DistanceRank } from '../../lib/fitness/home'

const medals = {
  1: { fill: '#e8bd55', label: 'Farthest' },
  2: { fill: '#c3cbd4', label: 'Second-farthest' },
  3: { fill: '#cf9168', label: 'Third-farthest' },
}

export default function DistanceMedal({ rank, sport }: { rank: DistanceRank; sport: string }) {
  const { fill, label } = medals[rank]
  const description = `${label} ${sport}`

  return (
    <svg role="img" aria-label={description} width="20" height="20" viewBox="0 0 20 20" fill={fill}>
      <title>{description}</title>
      <path d="M5 11.5 3.5 19 7 17.4l2 1.6 1-6 1 6 2-1.6 3.5 1.6-1.5-7.5Z" />
      <circle cx="10" cy="7.75" r="6.75" fillOpacity=".12" stroke={fill} strokeWidth="1.4" />
      <text x="10" y="11.1" textAnchor="middle" fontSize="9.5" fontWeight="700">
        {rank}
      </text>
    </svg>
  )
}
