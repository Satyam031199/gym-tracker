'use client'

import { useRouter } from 'next/navigation'
import { authClient } from '../../lib/auth/client'
import { quiet } from './ui'

export function SignOutButton() {
  const router = useRouter()
  return (
    <button type="button" className={quiet} onClick={async () => { await authClient.signOut(); router.replace('/auth/sign-in'); router.refresh() }}>
      Sign out
    </button>
  )
}
