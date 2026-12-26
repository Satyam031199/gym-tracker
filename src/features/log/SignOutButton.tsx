'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { authClient } from '../../lib/auth/client'
import { quiet } from './ui'

export function SignOutButton() {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  async function onClick() {
    setPending(true)
    try {
      const { error } = await authClient.signOut()
      if (error) { setPending(false); return }
      // Stays pending until the sign-in page replaces this one.
      router.replace('/auth/sign-in')
      router.refresh()
    } catch {
      setPending(false)
    }
  }

  return (
    <button type="button" className={`${quiet} disabled:opacity-60`} disabled={pending} onClick={onClick}>
      {pending ? 'Signing out…' : 'Sign out'}
    </button>
  )
}
