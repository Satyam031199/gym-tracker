'use client'

import { useMemo, useState } from 'react'
import type { LoggedSet } from '../log/history'
import { SHADES } from '../log/ui'
import { BodyOutline } from './BodyOutline'
import { MUSCLE_LABELS, MUSCLES, resolveTag, type Muscle, type UserTags } from './catalogue'
import { HEAT_STARTS, heatLevel, muscleLoad, type HeatWindow } from './heatmap'
import { TagExerciseDialog } from './TagExerciseDialog'

const WINDOWS: { days: HeatWindow; label: string }[] = [{ days: 7, label: '7 days' }, { days: 30, label: '30 days' }]

const setsText = (n: number) => (n === 1 ? '1 set' : `${n.toLocaleString('en-GB')} sets`)

/**
 * Muscles shaded by how many sets worked them in the last 7 or 30 days. A main muscle counts a set in full,
 * a supporting one half. `canTag` is false for the sample log, which has nothing to tag.
 */
export function BodyHeatmap({ sets, today, tags, canTag = true }: { sets: LoggedSet[]; today: string; tags: UserTags; canTag?: boolean }) {
  const [days, setDays] = useState<HeatWindow>(7)
  const [hovered, setHovered] = useState<Muscle | null>(null)
  const { load, untagged } = useMemo(() => muscleLoad(sets, (name) => resolveTag(name, tags), today, days), [sets, tags, today, days])

  const levels = Object.fromEntries(MUSCLES.map((m) => [m, heatLevel(load[m], days)])) as Record<Muscle, number>
  const titles = Object.fromEntries(MUSCLES.map((m) => [m, `${MUSCLE_LABELS[m]}: ${setsText(load[m])}`])) as Record<Muscle, string>
  const ranked = [...MUSCLES].sort((a, b) => load[b] - load[a] || MUSCLE_LABELS[a].localeCompare(MUSCLE_LABELS[b]))
  const trained = ranked.filter((m) => load[m] > 0)
  const rest = ranked.filter((m) => load[m] === 0)
  const most = trained[0]
  const notCounted = untagged.reduce((n, u) => n + u.sets, 0)
  const starts = HEAT_STARTS[days]
  const legend = ['Not trained', ...starts.map((s, i) => (starts[i + 1] ? `${s} to under ${starts[i + 1]} sets` : `${s} or more sets`))]

  const summary = trained.length === 0
    ? `Body heatmap: no muscles trained in the last ${days} days.`
    : `Body heatmap for the last ${days} days: ${trained.length} of ${MUSCLES.length} muscles trained. Most worked: ${MUSCLE_LABELS[most]}, ${setsText(load[most])}.`

  return (
    <div className="flex flex-col gap-5">
      <fieldset>
        <legend className="sr-only">Period</legend>
        <div className="flex w-fit gap-1 rounded-full bg-ink/[0.07] p-1">
          {WINDOWS.map((w) => (
            <button key={w.days} type="button" aria-pressed={days === w.days} onClick={() => setDays(w.days)}
              aria-label={`Last ${w.label}`}
              className="rounded-full px-3 py-1.5 text-sm font-medium text-steel transition-[color,background-color,box-shadow] duration-200 hover:text-ink aria-pressed:bg-chalk aria-pressed:text-ink aria-pressed:shadow-sm">
              {w.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid items-start gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)]">
        <div role="img" aria-label={summary} className="mx-auto w-full max-w-md">
          <BodyOutline levels={levels} titles={titles} highlight={hovered} onHover={setHovered} />
          <div aria-hidden className="mt-3 flex items-center justify-center gap-1.5 text-xs text-steel">
            <span>Fewer sets</span>
            {SHADES.map((shade, i) => <span key={shade} title={legend[i]} className={`size-[11px] rounded-[3px] ${shade}`} />)}
            <span>More</span>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium text-steel">Sets per muscle, last {days} days</h3>
          {trained.length === 0 ? <p className="mt-2 text-sm text-steel">Nothing logged in this period.</p> : (
            <ol data-muscle-list className="num mt-2 text-sm">
              {trained.map((m) => (
                <li key={m} onPointerEnter={() => setHovered(m)} onPointerLeave={() => setHovered(null)}
                  className={`flex items-center justify-between gap-3 rounded-md px-2 py-1 ${hovered === m ? 'bg-ink/[0.07]' : ''}`}>
                  <span className="flex items-center gap-2">
                    <span aria-hidden className={`size-2.5 rounded-full ${SHADES[levels[m]]}`} />
                    {MUSCLE_LABELS[m]}
                  </span>
                  <span className="font-medium">{load[m].toLocaleString('en-GB')}</span>
                </li>
              ))}
            </ol>
          )}
          {trained.length > 0 && rest.length > 0 && (
            <p className="mt-3 px-2 text-sm text-steel">Not trained: {rest.map((m) => MUSCLE_LABELS[m]).join(', ')}.</p>
          )}
        </div>
      </div>

      {notCounted > 0 && (
        <div data-untagged className="border-t border-ink/10 pt-4">
          <p className="text-sm text-steel">
            {setsText(notCounted)} not counted: {untagged.length === 1 ? 'this exercise has' : 'these exercises have'} no muscles yet.
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {untagged.map((u) => (
              <li key={u.name} className="flex items-center gap-2 rounded-full bg-ink/[0.07] py-1 pr-1 pl-3 text-sm">
                <span>{u.name} <span className="num text-steel">· {u.sets}</span></span>
                {canTag && <TagExerciseDialog exercise={u.name} />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
