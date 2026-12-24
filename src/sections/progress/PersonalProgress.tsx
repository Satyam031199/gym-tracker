import { Section } from '../../components/Section'
import { improvements, trainingDays, weeks, type Improvement } from '../../data/sample'
import { calendarWeeks, streakStats } from './calendar'

const card = 'rounded-2xl bg-chalk p-4 sm:p-6'
const heading = 'text-lg font-semibold [font-stretch:112%]'
const caption = 'mt-1 mb-4 text-sm text-steel'
const cell = 'size-5 rounded-[4px]'

// Parts from en-US, because en-GB shortens September to "Sept".
const dayFormat = new Intl.DateTimeFormat('en-US', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

/** "Mon 28 Sep" */
function dayName(date: string): string {
  const parts = Object.fromEntries(dayFormat.formatToParts(new Date(date)).map((p) => [p.type, p.value]))
  return `${parts.weekday} ${parts.day} ${parts.month}`
}

function unitFor(value: number, unit: Improvement['unit']): string {
  if (unit === 'kg') return 'kg'
  const word = unit === 'reps' ? 'rep' : 'session'
  return value === 1 ? word : `${word}s`
}

const grid = calendarWeeks(weeks[0].start, weeks.length, trainingDays)
const { sessions, longestWeeklyRun } = streakStats(trainingDays)

const stats = [
  { label: `Sessions in ${weeks.length} weeks`, value: sessions },
  { label: 'Longest run of weeks with 3 or more sessions', value: longestWeeklyRun },
]

export function PersonalProgress() {
  return (
    <Section id="progress" title="Show up. See it add up." intro="Every session fills a square, so you can see your consistency next to the numbers it has moved." sample>
      <div className="grid gap-4 md:grid-cols-2">
        <div className={card}>
          <h3 className={heading}>Training calendar</h3>
          <p className={caption}>One column a week, {dayName(grid[0][0].date)} to {dayName(grid[grid.length - 1][6].date)}</p>
          <div className="flex gap-2">
            <div aria-hidden className="grid grid-rows-7 gap-1 text-xs leading-5 text-steel">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((letter, i) => <span key={i}>{letter}</span>)}
            </div>
            <div role="img" aria-label={`Training calendar: ${sessions} sessions in ${weeks.length} weeks`} className="flex gap-1">
              {grid.map((week) => (
                <div key={week[0].date} className="grid grid-rows-7 gap-1">
                  {week.map((d) => {
                    const text = `${dayName(d.date)}: ${d.trained ? 'trained' : 'rest'}`
                    return <span key={d.date} aria-label={text} title={text} className={`${cell} ${d.trained ? 'bg-ink' : 'bg-ink/10'}`} />
                  })}
                </div>
              ))}
            </div>
          </div>
          <p aria-hidden className="mt-3 flex items-center gap-2 text-xs text-steel">
            <span className="size-3 rounded-[3px] bg-ink" />Trained
            <span className="ml-2 size-3 rounded-[3px] bg-ink/10" />Rest
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-4 md:grid-cols-1">
          {stats.map((stat) => (
            <div key={stat.label} className={`${card} flex flex-col justify-center`}>
              <dt className="text-sm text-steel">{stat.label}</dt>
              <dd className="mt-1 text-5xl font-semibold [font-stretch:112%]">{stat.value}</dd>
            </div>
          ))}
        </dl>

        <div className={`${card} md:col-span-2`}>
          <h3 className={heading}>Then and now</h3>
          <p className={caption}>From your starting point to where you are now</p>
          <ul className="divide-y divide-ink/10">
            {improvements.map((item) => (
              <li key={item.label} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                <span className="text-[15px] font-medium">{item.label}</span>
                <span className="num ml-auto flex items-baseline gap-4">
                  <span className="text-[15px] text-steel">
                    {item.before} <span aria-hidden>→</span><span className="sr-only">to</span> {item.after} {unitFor(item.after, item.unit)}
                  </span>
                  {/* Plate red is kept for large text: 24px here. */}
                  <span className="min-w-24 text-right text-2xl font-semibold text-plate">
                    +{item.after - item.before} <span className="sr-only">{unitFor(item.after - item.before, item.unit)} gained</span>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  )
}
