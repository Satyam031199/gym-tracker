'use client'

import { useEffect, useRef, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { removeSet } from '../../app/log/actions'
import type { UserTags } from '../muscles/catalogue'
import { LogForm } from './LogForm'
import { Modal } from './Modal'
import { primary, secondary } from './ui'
import type { SetInput } from './validate'

const iconButton = 'rounded-full p-2 text-steel transition-colors hover:bg-ink/10 hover:text-ink'
const icon = { 'aria-hidden': true, viewBox: '0 0 24 24', className: 'size-4.5', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** The edit and delete buttons on one logged set. Both open a modal; delete asks before it removes anything. */
export function SetActions({ set, summary, exercises, tags }: { set: SetInput & { id: string }; summary: string; exercises: string[]; tags: UserTags }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [mode, setMode] = useState<'edit' | 'delete' | null>(null)
  // The modal's content only exists while it is open, so each opening starts from the saved values.
  useEffect(() => { if (mode) dialog.current?.showModal() }, [mode])
  const close = () => dialog.current?.close()

  return (
    <div className="flex items-center gap-1">
      <button type="button" onClick={() => setMode('edit')} className={iconButton} aria-label={`Edit ${set.exercise}`} title="Edit">
        <svg {...icon}><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4zM13.5 6.5l4 4" /></svg>
      </button>
      <button type="button" onClick={() => setMode('delete')} className={iconButton} aria-label={`Delete ${set.exercise}`} title="Delete">
        <svg {...icon}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" /></svg>
      </button>

      <Modal ref={dialog} title={mode === 'delete' ? 'Delete this set?' : 'Edit set'} onClose={() => setMode(null)}>
        {mode === 'edit' && <LogForm set={set} exercises={exercises} tags={tags} onSaved={close} />}
        {mode === 'delete' && (
          <form action={removeSet}>
            <input type="hidden" name="id" value={set.id} />
            <p className="font-semibold">{set.exercise}</p>
            <p className="num text-sm text-steel">{summary}</p>
            <p className="mt-3 text-sm text-steel">This cannot be undone.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <ConfirmDelete />
              <button type="button" onClick={close} className={secondary}>Cancel</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}

function ConfirmDelete() {
  const { pending } = useFormStatus()
  return <button type="submit" disabled={pending} className={primary}>{pending ? 'Deleting…' : 'Delete set'}</button>
}
