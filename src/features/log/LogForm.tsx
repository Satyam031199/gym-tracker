'use client'

import { useActionState, useEffect, useId, useRef, useState } from 'react'
import { editSet, logSet, type LogState } from '../../app/log/actions'
import { formatDay } from '../../lib/dates'
import { resolveTag, type UserTags } from '../muscles/catalogue'
import { MusclePicker } from '../muscles/MusclePicker'
import { exerciseKey, type LastTime } from './history'
import type { SetInput } from './validate'
import { field, label, primary } from './ui'

/**
 * `exercises` are suggested as the name is typed, so the same lift is spelled the same way each time.
 * `lastTimes` (from lastTimes in history.ts) shows the set to beat once the name matches one already logged.
 * `tags` are the user's own muscle tags. A name neither they nor the built-in list know offers the muscle picker,
 * so the set counts on the body heatmap. It is optional: a set logged without muscles is simply left off.
 * With `set`, the form starts filled in with that set and saves changes to it instead of logging a new one.
 */
export function LogForm({ exercises = [], lastTimes = {}, tags = {}, set, onSaved }: { exercises?: string[]; lastTimes?: Record<string, LastTime>; tags?: UserTags; set?: SetInput & { id: string }; onSaved?: () => void }) {
  const [state, action, pending] = useActionState<LogState, FormData>(set ? editSet : logSet, {})
  const [exercise, setExercise] = useState(set?.exercise ?? '')
  const [picking, setPicking] = useState(false)
  const last = lastTimes[exerciseKey(exercise)]
  const unknown = exerciseKey(exercise) !== '' && !resolveTag(exercise, tags)
  const form = useRef<HTMLFormElement>(null)
  const listId = useId()
  // onSaved is left out of the dependencies on purpose: this runs once per result, not when the parent re-renders.
  useEffect(() => {
    if (!state.ok) return
    form.current?.reset()
    setExercise('')
    setPicking(false)
    onSaved?.()
  }, [state])

  return (
    <form ref={form} action={action} className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
      {set && <input type="hidden" name="id" value={set.id} />}
      <label className={label}>Exercise<input name="exercise" required maxLength={80} list={listId} autoComplete="off" value={exercise} onChange={(e) => setExercise(e.target.value)} className={field} /></label>
      <datalist id={listId}>{exercises.map((name) => <option key={name} value={name} />)}</datalist>
      <label className={label}>Weight (kg)<input name="weightKg" type="number" required min={0} max={1000} step={0.25} inputMode="decimal" defaultValue={set?.weightKg} className={field} /></label>
      <label className={label}>Reps<input name="reps" type="number" required min={1} max={1000} step={1} inputMode="numeric" defaultValue={set?.reps} className={field} /></label>
      <p aria-live="polite" className="-mt-2 text-sm text-steel empty:hidden sm:col-span-3">
        {last && <>Last time, {formatDay(last.date)}: <span className="font-medium text-ink">{last.weightKg} kg × {last.reps}</span></>}
      </p>
      {/* Collapsed to one line at first, so typing the start of a known name doesn't flash a large panel.
          The picker unmounts when the name becomes known, so muscles picked for another name are never sent. */}
      {unknown && (
        <div data-muscle-prompt className="rounded-xl border border-ink/15 p-4 sm:col-span-3">
          {picking ? <>
            <p className="mb-4 text-sm text-steel">Which muscles does this work? Optional: leave them blank to keep it off the heatmap.</p>
            <MusclePicker />
          </> : (
            <p className="flex flex-wrap items-center justify-between gap-2 text-sm text-steel">
              <span>New exercise. Add the muscles it works so it counts on your body heatmap.</span>
              <button type="button" onClick={() => setPicking(true)} className="font-medium text-ink underline">Add muscles</button>
            </p>
          )}
        </div>
      )}
      <div className="flex items-center gap-4 sm:col-span-3">
        <button type="submit" disabled={pending} className={primary}>{pending ? 'Saving…' : set ? 'Save changes' : 'Log set'}</button>
        <p aria-live="polite" className="text-sm font-medium text-plate">{pending ? '' : state.error}</p>
      </div>
    </form>
  )
}
