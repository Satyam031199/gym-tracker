'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { isAuthError } from '@neon/auth/next'
import { authClient } from '../../lib/auth/client'
import { field, label, primary, secondary } from './ui'

const UNREACHABLE = 'Could not reach the sign-in service. Check your connection and try again.'

export function AuthForm({ mode, initialError = null }: { mode: 'sign-in' | 'sign-up'; initialError?: string | null }) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(initialError)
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
      else setError(UNREACHABLE)
    } finally {
      setPending(false)
    }
  }

  async function onGoogle() {
    setPending(true)
    setError(null)
    try {
      // Sends the browser to Google. Neon Auth sends it back to /log, or to this page with ?error= if it fails or is cancelled.
      const origin = window.location.origin
      const { error } = await authClient.signIn.social({
        provider: 'google',
        callbackURL: `${origin}/log`,
        errorCallbackURL: `${origin}/auth/${mode}`,
      })
      if (error) { setError(error.message ?? 'Google sign-in did not work. Try again.'); setPending(false) }
      // On success the page navigates away, so leave the buttons disabled.
    } catch (e) {
      setError(isAuthError(e) ? e.message || 'Google sign-in did not work. Try again.' : UNREACHABLE)
      setPending(false)
    }
  }

  return (
    <div className="space-y-6">
      <button type="button" onClick={onGoogle} disabled={pending} className={`${secondary} w-full`}>
        <GoogleIcon />
        Continue with Google
      </button>
      <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-steel" aria-hidden="true">
        <span className="h-px flex-1 bg-ink/15" />or<span className="h-px flex-1 bg-ink/15" />
      </div>
      <form onSubmit={onSubmit} className="space-y-4">
        {signUp && <label className={label}>Name<input name="name" required autoComplete="name" className={field} /></label>}
        <label className={label}>Email<input name="email" type="email" required autoComplete="email" className={field} /></label>
        <label className={label}>Password
          <input name="password" type="password" required minLength={8} autoComplete={signUp ? 'new-password' : 'current-password'} className={field} />
        </label>
        {error && <p role="alert" className="text-sm font-medium text-plate">{error}</p>}
        <button type="submit" disabled={pending} className={`${primary} w-full`}>{pending ? (signUp ? 'Creating account…' : 'Signing in…') : signUp ? 'Create account' : 'Sign in'}</button>
        <p className="text-sm text-steel">
          {signUp ? <>Already have an account? <Link href="/auth/sign-in" className="font-medium text-ink underline">Sign in</Link></>
            : <>New here? <Link href="/auth/sign-up" className="font-medium text-ink underline">Create an account</Link></>}
        </p>
      </form>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-5 shrink-0">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}
