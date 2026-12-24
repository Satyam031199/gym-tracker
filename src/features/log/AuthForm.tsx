'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { isAuthError } from '@neon/auth/next'
import { authClient } from '../../lib/auth/client'
import { field, label, primary } from './ui'

export function AuthForm({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const signUp = mode === 'sign-up'

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const email = String(form.get('email'))
    const password = String(form.get('password'))
    setPending(true)
    setError(null)
    try {
      const { error } = signUp
        ? await authClient.signUp.email({ email, password, name: String(form.get('name')) })
        : await authClient.signIn.email({ email, password })
      if (error) { setError(error.message ?? 'That did not work. Try again.'); return }
      router.replace('/log')
      router.refresh()
    } catch (e) {
      // The Neon client throws an AuthError for any non-OK response, such as a wrong password.
      if (isAuthError(e)) setError(e.status === 401 ? 'Invalid email or password.' : e.message || 'That did not work. Try again.')
      else setError('Could not reach the sign-in service. Check your connection and try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {signUp && <label className={label}>Name<input name="name" required autoComplete="name" className={field} /></label>}
      <label className={label}>Email<input name="email" type="email" required autoComplete="email" className={field} /></label>
      <label className={label}>Password
        <input name="password" type="password" required minLength={8} autoComplete={signUp ? 'new-password' : 'current-password'} className={field} />
      </label>
      {error && <p role="alert" className="text-sm font-medium text-plate">{error}</p>}
      <button type="submit" disabled={pending} className={`${primary} w-full`}>{pending ? 'Please wait…' : signUp ? 'Create account' : 'Sign in'}</button>
      <p className="text-sm text-steel">
        {signUp ? <>Already have an account? <Link href="/auth/sign-in" className="font-medium text-ink underline">Sign in</Link></>
          : <>New here? <Link href="/auth/sign-up" className="font-medium text-ink underline">Create an account</Link></>}
      </p>
    </form>
  )
}
