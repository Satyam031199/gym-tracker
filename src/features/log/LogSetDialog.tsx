'use client'

import { useRef, useState } from 'react'
import type { UserTags } from '../muscles/catalogue'
import type { LastTime } from './history'
import { LogForm } from './LogForm'
import { Modal } from './Modal'
import { primary } from './ui'

/** A "Log a set" button that opens the form in a modal. */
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

      <Modal ref={dialog} title="Log a set">
        <LogForm exercises={exercises} lastTimes={lastTimes} tags={tags} onSaved={() => { dialog.current?.close(); setSaved(true) }} />
      </Modal>
    </div>
  )
}
