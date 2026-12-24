export type Day = { date: string; trained: boolean }

const DAY = 86_400_000
const SESSIONS_PER_WEEK = 3

const toIso = (time: number) => new Date(time).toISOString().slice(0, 10)

/** UTC time of a YYYY-MM-DD date. UTC has no clock changes, so every day is the same length. */
function toTime(date: string): number {
  const [year, month, day] = date.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

/** One inner array per week, Monday first. Trained dates outside the range are ignored. */
export function calendarWeeks(firstMonday: string, weekCount: number, trained: string[]): Day[][] {
  const start = toTime(firstMonday)
  const done = new Set(trained)
  return Array.from({ length: weekCount }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const date = toIso(start + (week * 7 + day) * DAY)
      return { date, trained: done.has(date) }
    }),
  )
}

/** longestWeeklyRun: the most consecutive weeks with at least 3 sessions. */
export function streakStats(trained: string[]): { sessions: number; longestWeeklyRun: number } {
  const perWeek = new Map<number, number>() // keyed by the time of the week's Monday
  for (const date of trained) {
    const time = toTime(date)
    const monday = time - ((new Date(time).getUTCDay() + 6) % 7) * DAY
    perWeek.set(monday, (perWeek.get(monday) ?? 0) + 1)
  }

  let longestWeeklyRun = 0
  let run = 0
  let previous = 0
  for (const [monday, count] of [...perWeek].sort(([a], [b]) => a - b)) {
    if (count < SESSIONS_PER_WEEK) run = 0
    else run = monday - previous === 7 * DAY ? run + 1 : 1
    previous = monday
    longestWeeklyRun = Math.max(longestWeeklyRun, run)
  }

  return { sessions: trained.length, longestWeeklyRun }
}
