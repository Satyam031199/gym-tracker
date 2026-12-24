import type { PersonalRecord, Week } from '../../data/sample'
import { linearScale, niceTicks } from './scale'

// Data in ink, personal records in plate, grid in faint ink. Plate is for marks only: small text stays ink or steel.
const WIDTH = 400
const HEIGHT = 240
const PLOT = { left: 48, right: 388, top: 28, bottom: 210 }
const svg = 'num block h-auto w-full text-ink'

const day = (date: string) => new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const num = (value: number) => value.toLocaleString('en-GB')

function Grid({ ticks, y }: { ticks: number[]; y: (v: number) => number }) {
  return ticks.map((tick) => (
    <g key={tick}>
      <line x1={PLOT.left} x2={PLOT.right} y1={y(tick)} y2={y(tick)} stroke="currentColor" strokeOpacity={0.12} />
      <text x={PLOT.left - 8} y={y(tick) + 4} textAnchor="end" fontSize={13} fill="var(--color-steel)">{num(tick)}</text>
    </g>
  ))
}

/** Dates under the first, middle and last week. */
function WeekLabels({ weeks, x }: { weeks: Week[]; x: (i: number) => number }) {
  return [0, Math.floor((weeks.length - 1) / 2), weeks.length - 1].map((i, n) => (
    <text key={i} x={x(i)} y={PLOT.bottom + 20} textAnchor={(['start', 'middle', 'end'] as const)[n]} fontSize={13} fill="var(--color-steel)">{day(weeks[i].start)}</text>
  ))
}

export function StrengthChart({ weeks }: { weeks: Week[] }) {
  const values = weeks.map((w) => w.deadliftTopKg)
  const ticks = niceTicks(Math.min(...values), Math.max(...values), 4)
  const x = linearScale([0, weeks.length - 1], [PLOT.left + 6, PLOT.right - 6])
  const y = linearScale([ticks[0], ticks[ticks.length - 1]], [PLOT.bottom, PLOT.top])
  const last = weeks.length - 1
  const change = values[last] >= values[0] ? 'rose' : 'fell'

  return (
    <svg data-chart="strength" className={svg} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img"
      aria-label={`Deadlift top set ${change} from ${values[0]} kg to ${values[last]} kg over ${weeks.length} weeks`}>
      <Grid ticks={ticks} y={y} />
      <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(last)} cy={y(values[last])} r={6} fill="var(--color-plate)" stroke="var(--color-chalk)" strokeWidth={2} />
      <text x={PLOT.right} y={y(values[last]) - 12} textAnchor="end" fontSize={14} fontWeight={700} fill="currentColor">{values[last]} kg</text>
      {/* Wide, invisible targets so each week can be hovered. */}
      {weeks.map((w, i) => (
        <circle key={w.start} cx={x(i)} cy={y(w.deadliftTopKg)} r={12} fill="transparent">
          <title>{`Week of ${day(w.start)}: ${w.deadliftTopKg} kg`}</title>
        </circle>
      ))}
      <WeekLabels weeks={weeks} x={x} />
    </svg>
  )
}

export function VolumeChart({ weeks }: { weeks: Week[] }) {
  const values = weeks.map((w) => w.volumeKg)
  const ticks = niceTicks(0, Math.max(...values), 4)
  const slot = (PLOT.right - PLOT.left) / weeks.length
  const bar = Math.min(slot - 6, 24)
  const centre = (i: number) => PLOT.left + slot * (i + 0.5)
  const y = linearScale([0, ticks[ticks.length - 1]], [PLOT.bottom, PLOT.top])
  const r = 4

  return (
    <svg data-chart="volume" className={svg} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img"
      aria-label={`Weekly training volume over ${weeks.length} weeks: ${num(values[0])} kg in the first week, ${num(values[values.length - 1])} kg in the latest, peaking at ${num(Math.max(...values))} kg`}>
      <Grid ticks={ticks} y={y} />
      {weeks.map((w, i) => (
        // Rounded at the top, square on the baseline.
        <path key={w.start} fill="currentColor"
          d={`M${centre(i) - bar / 2},${PLOT.bottom}V${y(w.volumeKg) + r}q0,${-r} ${r},${-r}h${bar - 2 * r}q${r},0 ${r},${r}V${PLOT.bottom}Z`}>
          <title>{`Week of ${day(w.start)}: ${num(w.volumeKg)} kg`}</title>
        </path>
      ))}
      <WeekLabels weeks={weeks} x={(i) => (i === 0 ? centre(i) - bar / 2 : i === weeks.length - 1 ? centre(i) + bar / 2 : centre(i))} />
    </svg>
  )
}

/** Runs down the page, so labels on nearby dates do not collide on narrow screens. */
export function RecordsTimeline({ records }: { records: PersonalRecord[] }) {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date))
  const times = sorted.map((r) => Date.parse(r.date))
  const height = 320
  const axis = 72
  const y = linearScale([times[0], times[times.length - 1]], [16, height - 16])
  const describe = (r: PersonalRecord) => `${r.exercise} ${r.kg} kg × ${r.reps}`

  return (
    <svg data-chart="records" className={svg} viewBox={`0 0 ${WIDTH} ${height}`} role="img"
      aria-label={`Record lifts: ${sorted.map((r) => `${day(r.date)}, ${describe(r)}`).join('; ')}`}>
      <line x1={axis} x2={axis} y1={16} y2={height - 16} stroke="currentColor" strokeOpacity={0.3} strokeWidth={2} />
      {sorted.map((r, i) => (
        <g key={`${r.date}-${r.exercise}`}>
          <circle cx={axis} cy={y(times[i])} r={6} fill="var(--color-plate)" stroke="var(--color-chalk)" strokeWidth={2} />
          <text x={axis - 16} y={y(times[i]) + 4} textAnchor="end" fontSize={13} fill="var(--color-steel)">{day(r.date)}</text>
          <text x={axis + 16} y={y(times[i]) + 5} fontSize={14} fontWeight={600} fill="currentColor">{describe(r)}</text>
        </g>
      ))}
    </svg>
  )
}
