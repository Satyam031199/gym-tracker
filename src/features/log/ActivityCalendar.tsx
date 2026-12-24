import { formatDate, formatMonth, formatWeekday } from '../../lib/dates'
import { activityLevel, activityWeeks, LEVEL_STARTS, type LoggedSet } from './history'

// One hue, light to dark (light to bright in dark mode): more sets, stronger ink.
const SHADES = ['bg-ink/10', 'bg-ink/30', 'bg-ink/55', 'bg-ink/80', 'bg-ink'] as const
const cell = 'aspect-square w-full rounded-[3px]'
const key = 'size-[11px] rounded-[3px]'
const DAY_LETTERS = ['Mon', '', 'Wed', '', 'Fri', '', '']

const setsText = (n: number) => (n === 0 ? 'no sets' : n === 1 ? '1 set' : `${n} sets`)

const levelText = [
  'Rest day',
  ...LEVEL_STARTS.map((start, i) => (LEVEL_STARTS[i + 1] ? `${start} to ${LEVEL_STARTS[i + 1] - 1} sets` : `${start} or more sets`)),
]

export function ActivityCalendar({ today, sets }: { today: string; sets: LoggedSet[] }) {
  const grid = activityWeeks(today, sets)
  const shown = grid.flat().filter((d) => !d.future)
  const days = shown.filter((d) => d.sets > 0).length
  // A month name sits over the first week that starts in that month, if the previous name is far enough away.
  let lastLabel = -4
  const months = grid.map((week, i) => {
    const starts = i === 0 || formatMonth(week[0].date) !== formatMonth(grid[i - 1][0].date)
    if (!starts || i - lastLabel < 4) return ''
    lastLabel = i
    return formatMonth(week[0].date)
  })

  return (
    <div>
      {/* Cells grow to fill the card but never shrink below 11px; past that the grid scrolls.
          dir="rtl" starts the scroll at the right, so a narrow screen shows the latest weeks first. */}
      <div dir="rtl" className="overflow-x-auto pb-2">
        <div dir="ltr" role="img" aria-label={`Activity calendar: ${days} training ${days === 1 ? 'day' : 'days'} from ${formatDate(shown[0].date)} to ${formatDate(today)}`}
          className="grid min-w-max grid-flow-col grid-cols-[auto_repeat(53,minmax(11px,1fr))] grid-rows-[14px_repeat(7,auto)] gap-[3px] text-[10px] leading-none text-steel">
          <span />
          {DAY_LETTERS.map((d, i) => <span key={i} aria-hidden className="self-center pr-1">{d}</span>)}
          {grid.map((week, i) => [
            <span key={`m${week[0].date}`} aria-hidden className="w-0 whitespace-nowrap">{months[i]}</span>,
            ...week.map((d) => d.future
              ? <span key={d.date} className={cell} />
              : <span key={d.date} data-level={activityLevel(d.sets)} title={`${formatWeekday(d.date)} ${formatDate(d.date)}: ${setsText(d.sets)}`}
                className={`${cell} ${SHADES[activityLevel(d.sets)]}`} />),
          ])}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end gap-1.5 text-xs text-steel">
        <span>Fewer sets</span>
        {SHADES.map((shade, i) => <span key={shade} title={levelText[i]} className={`${key} ${shade}`} />)}
        <span>More</span>
      </div>
    </div>
  )
}
