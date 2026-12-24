// Illustrative sample data for the landing and sign-in pages. It is made up: it does not describe real users.
// Dates are UTC YYYY-MM-DD strings.

export type Week = { start: string; deadliftTopKg: number; volumeKg: number } // start is a Monday, YYYY-MM-DD
export type Improvement = { label: string; before: number; after: number; unit: 'kg' | 'reps' | 'sessions' }

export const weeks: Week[] = [
  { start: '2026-09-28', deadliftTopKg: 150, volumeKg: 25500 },
  { start: '2026-10-05', deadliftTopKg: 152.5, volumeKg: 26700 },
  { start: '2026-10-12', deadliftTopKg: 155, volumeKg: 27900 },
  { start: '2026-10-19', deadliftTopKg: 155, volumeKg: 24400 },
  { start: '2026-10-26', deadliftTopKg: 160, volumeKg: 29400 },
  { start: '2026-11-02', deadliftTopKg: 162.5, volumeKg: 28700 },
  { start: '2026-11-09', deadliftTopKg: 162.5, volumeKg: 30900 },
  { start: '2026-11-16', deadliftTopKg: 167.5, volumeKg: 27600 },
  { start: '2026-11-23', deadliftTopKg: 170, volumeKg: 32200 },
  { start: '2026-11-30', deadliftTopKg: 172.5, volumeKg: 33400 },
  { start: '2026-12-07', deadliftTopKg: 175, volumeKg: 34600 },
  { start: '2026-12-14', deadliftTopKg: 180, volumeKg: 29100 },
]

export const trainingDays: string[] = [
  '2026-09-28', '2026-09-30', '2026-10-02',
  '2026-10-05', '2026-10-07', '2026-10-10',
  '2026-10-12', '2026-10-15', '2026-10-16',
  '2026-10-19', '2026-10-22',
  '2026-10-26', '2026-10-27', '2026-10-29', '2026-10-31',
  '2026-11-02', '2026-11-04', '2026-11-06',
  '2026-11-09', '2026-11-10', '2026-11-13',
  '2026-11-16', '2026-11-19', '2026-11-21',
  '2026-11-23', '2026-11-25', '2026-11-26', '2026-11-28',
  '2026-11-30', '2026-12-01', '2026-12-03', '2026-12-05',
  '2026-12-07', '2026-12-08', '2026-12-10', '2026-12-12',
  '2026-12-14', '2026-12-17', '2026-12-19',
]

// Lifts run from the starting point to the latest. Only sessions compares the first four weeks with the last four.
export const improvements: Improvement[] = [
  { label: 'Deadlift', before: 150, after: 180, unit: 'kg' },
  { label: 'Back squat', before: 120, after: 140, unit: 'kg' },
  { label: 'Bench press', before: 87.5, after: 100, unit: 'kg' },
  { label: 'Pull-ups in one set', before: 6, after: 11, unit: 'reps' },
  { label: 'Sessions in four weeks', before: 11, after: 15, unit: 'sessions' },
]
