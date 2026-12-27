'use client'

import { useId, type ReactNode, type RefObject } from 'react'

/**
 * A native modal <dialog> with a title and a close button. The browser keeps focus inside it,
 * closes it on Esc and returns focus to the button that opened it.
 * A centred panel on wide screens, a bottom sheet on phones.
 */
export function Modal({ ref, title, onClose, children }: { ref: RefObject<HTMLDialogElement | null>; title: string; onClose?: () => void; children: ReactNode }) {
  const titleId = useId()
  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={onClose}
      // A click on the backdrop lands on the dialog itself, outside its padded panel.
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}
      className="m-auto w-[min(40rem,calc(100%-2rem))] rounded-2xl bg-chalk p-0 text-ink shadow-2xl backdrop:bg-black/50 max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none">
      <div className="p-6 max-sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-lg font-semibold font-stretch-112%">{title}</h2>
          <button type="button" onClick={() => ref.current?.close()} className="rounded-full p-2 text-steel hover:text-ink" aria-label="Close">
            <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M3 3l10 10M13 3L3 13" /></svg>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
