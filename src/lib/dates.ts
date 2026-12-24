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
