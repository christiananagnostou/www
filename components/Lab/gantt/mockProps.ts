import type { Dayjs } from 'dayjs'
import type { ItemProps } from '.'

// Sample items for the Gantt chart
export const getSampleItems = (today: Dayjs): ItemProps[] => [
  {
    id: 1,
    startDate: today.subtract(2, 'days'),
    endDate: today.add(5, 'days'),
    title: 'Project Kickoff',
    barColor: '#ffc0cb', // Pastel Pink
    barLabel: 'Kickoff',
    parentId: undefined,
  },
  {
    id: 2,
    startDate: today.add(1, 'days'),
    endDate: today.add(6, 'days'),
    title: 'Core Development',
    barColor: '#e0bbff', // Pastel Purple
    barLabel: 'Development',
    parentId: 1,
  },
  {
    id: 3,
    startDate: today.add(7, 'days'),
    endDate: today.add(10, 'days'),
    title: 'Testing',
    barColor: '#ffdab9', // Pastel Orange
    barLabel: 'Testing',
    parentId: 2,
  },
  {
    id: 4,
    startDate: today.add(11, 'days'),
    endDate: today.add(14, 'days'),
    title: 'Review',
    barColor: '#e6e6fa', // Pastel Lilac
    barLabel: 'Review',
    parentId: 2,
  },
  {
    id: 5,
    startDate: today.subtract(1, 'days'),
    endDate: today.add(4, 'days'),
    title: 'Preparation',
    barColor: '#b0e0e6', // Pastel Mint
    barLabel: 'Prep',
    parentId: 1,
  },
  {
    id: 6,
    startDate: today.add(6, 'days'),
    endDate: today.add(12, 'days'),
    title: 'Feature Enhancement',
    barColor: '#f08080', // Pastel Coral
    barLabel: 'Development',
    parentId: 1,
  },
  {
    id: 7,
    startDate: today.add(13, 'days'),
    endDate: today.add(16, 'days'),
    title: 'Testing',
    barColor: '#ffb6c1', // Pastel Pink
    barLabel: 'Testing',
    parentId: 6,
  },
  {
    id: 8,
    startDate: today.add(17, 'days'),
    endDate: today.add(20, 'days'),
    title: 'Review',
    barColor: '#98fb98', // Pastel Green
    barLabel: 'Review',
    parentId: 6,
  },
  {
    id: 9,
    startDate: today.add(21, 'days'),
    endDate: today.add(25, 'days'),
    title: 'Final Integration',
    barColor: '#ffccff', // Pastel Magenta
    barLabel: 'Integration',
    parentId: 1,
  },
  {
    id: 10,
    startDate: today.add(26, 'days'),
    endDate: today.add(30, 'days'),
    title: 'Project Launch',
    barColor: '#dd853f', // Pastel Brown
    barLabel: 'Launch',
    parentId: 1,
  },
]
