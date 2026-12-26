'use client'

import { useRef, useState } from 'react'
import type { UserTags } from '../muscles/catalogue'
import type { LastTime } from './history'
import { LogForm } from './LogForm'
import { primary } from './ui'

/**
 * A "Log a set" button that opens the form in a native modal <dialog>. The browser keeps focus inside it,
 * closes it on Esc and returns focus to the button. A centred panel on wide screens, a bottom sheet on phones.
 */
export function LogSetDialog({ exercises, lastTimes, tags }: { exercises: string[]; lastTimes: Record<string, LastTime>; tags: UserTags }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [saved, setSaved] = useState(false)

  function open() {
    setSaved(false)
    dialog.current?.showModal()
    dialog.current?.querySelector<HTMLInputElement>('input[name=exercise]')?.focus()
  }

  return (
    // The button comes first so an empty message leaves no gap before it; on wide screens the message sits to its left.
    <div className="flex items-center gap-4 sm:flex-row-reverse">
      <button type="button" onClick={open} className={primary}>Log a set</button>
      <p aria-live="polite" className="text-sm font-medium text-steel">{saved ? 'Set logged.' : ''}</p>

      <dialog ref={dialog} aria-labelledby="log-set-title"
        // A click on the backdrop lands on the dialog itself, outside its padded panel.
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}
        className="m-auto w-[min(40rem,calc(100%-2rem))] rounded-2xl bg-chalk p-0 text-ink shadow-2xl backdrop:bg-black/50 max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none">
        <div className="p-6 max-sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 id="log-set-title" className="text-lg font-semibold font-stretch-112%">Log a set</h2>
            <button type="button" onClick={() => dialog.current?.close()} className="rounded-full p-2 text-steel hover:text-ink" aria-label="Close">
              <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M3 3l10 10M13 3L3 13" /></svg>
            </button>
          </div>
          <LogForm exercises={exercises} lastTimes={lastTimes} tags={tags} onSaved={() => { dialog.current?.close(); setSaved(true) }} />
        </div>
      </dialog>
    </div>
  )
}
