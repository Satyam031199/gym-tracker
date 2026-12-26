'use client'

import { useActionState, useEffect, useRef } from 'react'
import { tagExercise, type TagState } from '../../app/log/actions'
import { primary } from '../log/ui'
import { MusclePicker } from './MusclePicker'

/** A "Tag" button for an exercise already in the log, opening the muscle picker in a native modal <dialog>. */
export function TagExerciseDialog({ exercise }: { exercise: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [state, action, pending] = useActionState<TagState, FormData>(tagExercise, {})
  useEffect(() => { if (state.ok) dialog.current?.close() }, [state])

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()}
        className="rounded-full bg-chalk px-3 py-1 text-xs font-semibold text-ink hover:bg-ink hover:text-chalk">
        Tag<span className="sr-only"> {exercise} with muscles</span>
      </button>
      <dialog ref={dialog} aria-label={`Muscles for ${exercise}`}
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}
        className="m-auto w-[min(40rem,calc(100%-2rem))] rounded-2xl bg-chalk p-0 text-ink shadow-2xl backdrop:bg-black/50 max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none">
        <form action={action} className="grid gap-5 p-6 max-sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold font-stretch-112%">Which muscles does {exercise} work?</h2>
            <button type="button" onClick={() => dialog.current?.close()} className="rounded-full p-2 text-steel hover:text-ink" aria-label="Close">
              <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M3 3l10 10M13 3L3 13" /></svg>
            </button>
          </div>
          <input type="hidden" name="exercise" value={exercise} />
          <MusclePicker />
          <div className="flex items-center gap-4">
            <button type="submit" disabled={pending} className={primary}>{pending ? 'Saving…' : 'Save muscles'}</button>
            <p aria-live="polite" className="text-sm font-medium text-plate">{pending ? '' : state.error}</p>
          </div>
        </form>
      </dialog>
    </>
  )
}
