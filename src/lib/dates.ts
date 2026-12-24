/** Dates are UTC YYYY-MM-DD strings. Names come from fixed lists, so output never depends on the browser's Intl data. */

export const DAY = 86_400_000

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** UTC time of a YYYY-MM-DD date. UTC has no clock changes, so every day is the same length. */
export function toTime(date: string): number {
  const [year, month, day] = date.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

/** "28 Sep" */
export function formatDay(date: string): string {
  const d = new Date(date)
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`
}

/** "Mon" */
export function formatWeekday(date: string): string {
  return WEEKDAYS[new Date(date).getUTCDay()]
}

/** The UTC YYYY-MM-DD date of a time. */
export const toIso = (time: number) => new Date(time).toISOString().slice(0, 10)

/** The Monday that starts the week of a date, Monday to Sunday. */
export function mondayOf(date: string): string {
  const time = toTime(date)
  return toIso(time - ((new Date(time).getUTCDay() + 6) % 7) * DAY)
}

/** "Sep" */
export function formatMonth(date: string): string {
  return MONTHS[new Date(date).getUTCMonth()]
}

/** "28 Sep 2026" */
export function formatDate(date: string): string {
  return `${formatDay(date)} ${new Date(date).getUTCFullYear()}`
}

/** Today's date in the UK, where the app's users train. */
export function londonToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(now)
}

/** The same day `months` months away, or the month's last day if it is shorter: 31 Mar minus 1 month is 28 Feb. */
export function shiftMonths(date: string, months: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const target = new Date(Date.UTC(year, month - 1 + months, 1))
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  return toIso(Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), Math.min(day, lastDay)))
}
