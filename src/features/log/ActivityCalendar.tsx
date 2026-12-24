'use client'

import { useMemo, useRef, useState } from 'react'
import { DAY, formatDate, formatWeekday, toIso, toTime } from '../../lib/dates'
import { activityLevel, activityWeeks, dayDetail, LEVEL_STARTS, monthLabels, type LoggedSet } from './history'

// One hue, light to dark (light to bright in dark mode): more sets, stronger ink.
const SHADES = ['bg-ink/10', 'bg-ink/30', 'bg-ink/55', 'bg-ink/80', 'bg-ink'] as const
const cell = 'aspect-square w-full rounded-[3px]'
const key = 'size-[11px] rounded-[3px]'
const DAY_LETTERS = ['Mon', '', 'Wed', '', 'Fri', '', '']

const setsText = (n: number) => (n === 0 ? 'no sets' : n === 1 ? '1 set' : `${n} sets`)
const dayName = (date: string) => `${formatWeekday(date)} ${formatDate(date)}`
const kg = (v: number) => v.toLocaleString('en-GB')

const levelText = [
  'Rest day',
  ...LEVEL_STARTS.map((start, i) => (LEVEL_STARTS[i + 1] ? `${start} to ${LEVEL_STARTS[i + 1] - 1} sets` : `${start} or more sets`)),
]

// Columns are weeks, so left and right move a week and up and down move a day.
const STEPS: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }

export function ActivityCalendar({ today, sets }: { today: string; sets: LoggedSet[] }) {
  const grid = useMemo(() => activityWeeks(today, sets), [today, sets])
  const shown = grid.flat().filter((d) => !d.future)
  const first = shown[0].date
  const days = shown.filter((d) => d.sets > 0)
  const [selected, setSelected] = useState(days.at(-1)?.date ?? today)
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const detail = dayDetail(sets, selected)
  const count = detail.reduce((n, e) => n + e.sets.length, 0)

  const months = monthLabels(grid)

  function onKeyDown(e: React.KeyboardEvent) {
    const step = STEPS[e.key]
    if (!step) return
    e.preventDefault()
    const next = toIso(toTime(selected) + step * DAY)
    if (next < first || next > today) return
    setSelected(next)
    buttons.current.get(next)?.focus()
  }

  return (
    <div>
      {/* Cells grow to fill the card but never shrink below 11px; past that the grid scrolls.
          dir="rtl" starts the scroll at the right, so a narrow screen shows the latest weeks first.
          pr-1 leaves room for the selected day's ring and focus outline, which the scroll box would otherwise clip. */}
      <div dir="rtl" className="overflow-x-auto pb-2">
        <div dir="ltr" role="group" onKeyDown={onKeyDown}
          aria-label={`Activity calendar: ${days.length} training ${days.length === 1 ? 'day' : 'days'} from ${formatDate(first)} to ${formatDate(today)}. Use the arrow keys to move between days.`}
          className="grid min-w-max grid-flow-col pr-1 grid-cols-[auto_repeat(53,minmax(11px,1fr))] grid-rows-[14px_repeat(7,auto)] gap-[3px] text-[10px] leading-none text-steel">
          <span />
          {DAY_LETTERS.map((d, i) => <span key={i} aria-hidden className="self-center pr-1">{d}</span>)}
          {grid.map((week, i) => [
            <span key={`m${week[0].date}`} aria-hidden className="w-0 whitespace-nowrap">{months[i]}</span>,
            // --w is the week's column, so the squares fill in left to right on load.
            ...week.map((d) => d.future
              ? <span key={d.date} className={cell} />
              : <button key={d.date} type="button" data-level={activityLevel(d.sets)} style={{ '--w': i } as React.CSSProperties}
                ref={(el) => { if (el) buttons.current.set(d.date, el); else buttons.current.delete(d.date) }}
                // Only the selected day is in the tab order; the arrow keys reach the rest.
                tabIndex={d.date === selected ? 0 : -1} aria-pressed={d.date === selected}
                aria-label={`${dayName(d.date)}: ${setsText(d.sets)}`} title={`${dayName(d.date)}: ${setsText(d.sets)}`}
                onClick={() => setSelected(d.date)}
                className={`${cell} ${SHADES[activityLevel(d.sets)]} cell-in cursor-pointer outline-offset-1 transition-[scale,box-shadow] duration-150 hover:scale-125 hover:ring-1 hover:ring-ink/50 focus-visible:outline-2 aria-pressed:ring-2 aria-pressed:ring-plate`} />),
          ])}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end gap-1.5 text-xs text-steel">
        <span>Fewer sets</span>
        {SHADES.map((shade, i) => <span key={shade} title={levelText[i]} className={`${key} ${shade}`} />)}
        <span>More</span>
      </div>

      <div data-day-detail className="mt-5 border-t border-ink/10 pt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[15px] font-semibold">{dayName(selected)}</h3>
          <p aria-live="polite" className="text-sm text-steel">
            {count === 0 ? 'Rest day' : `${setsText(count)} · ${detail.length} ${detail.length === 1 ? 'exercise' : 'exercises'}`}
          </p>
        </div>
        {count === 0 ? <p className="mt-2 text-sm text-steel">Nothing logged on this day. Pick a shaded square to see a training day.</p> : (
          // Keyed on the day, so the cards fade in afresh each time a new day is picked.
          <ul key={selected} className="mt-3 grid gap-3 sm:grid-cols-2">
            {detail.map((exercise, i) => (
              <li key={exercise.name} className="fade-in rounded-xl bg-chalk p-4" style={{ '--i': i } as React.CSSProperties}>
                <p className="font-semibold">{exercise.name}</p>
                <ol className="num mt-2 flex flex-wrap gap-1.5 text-sm">
                  {exercise.sets.map((s, i) => (
                    <li key={i} className="rounded-full bg-ink/[0.07] px-2.5 py-1">
                      <span className="sr-only">Set {i + 1}: </span>{kg(s.weightKg)} kg × {s.reps}
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
