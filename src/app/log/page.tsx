import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '../../lib/auth/server'
import { site } from '../../config/site'
import { listSets, photoUrl } from '../../features/log/sets'
import { LogForm } from '../../features/log/LogForm'
import { SignOutButton } from '../../features/log/SignOutButton'
import { removeSet } from './actions'

export const metadata: Metadata = { title: 'Your log' }

const when = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/London' })

export default async function LogPage() {
  // The proxy redirects signed-out visitors, but the page checks again: the proxy is not the security boundary.
  const { data: session } = await auth.getSession()
  if (!session?.user) redirect('/auth/sign-in')
  const sets = await Promise.all((await listSets(session.user.id)).map(async (s) => ({ ...s, url: s.photoKey ? await photoUrl(s.photoKey) : null })))

  return (
    <main className="min-h-svh bg-studio px-6 py-6 wide:px-12">
      <header className="flex items-center justify-between">
        <Link href="/" className="text-[15px] font-semibold tracking-tight [font-stretch:112%]">{site.name}</Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-steel sm:inline">{session.user.email}</span>
          <SignOutButton />
        </div>
      </header>

      <div className="mx-auto mt-12 max-w-3xl">
        <h1 className="display text-5xl">Your log</h1>
        <section className="mt-8 rounded-2xl bg-chalk/70 p-6"><LogForm /></section>

        <section className="mt-10" aria-labelledby="recent">
          <h2 id="recent" className="text-lg font-semibold">Recent sets</h2>
          {sets.length === 0 ? <p className="mt-3 text-steel">No sets yet. Log your first one above.</p> : (
            <ul className="mt-4 divide-y divide-ink/10">
              {sets.map((s) => (
                <li key={s.id} data-set className="flex items-center gap-4 py-4">
                  {s.url &&
                    <img src={s.url} alt={`Photo for ${s.exercise}`} width={56} height={56} className="size-14 rounded-lg object-cover" />}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{s.exercise}</p>
                    <p className="num text-sm text-steel">{s.weightKg} kg × {s.reps} · {when.format(s.loggedAt)}</p>
                  </div>
                  <form action={removeSet}>
                    <input type="hidden" name="id" value={s.id} />
                    <button type="submit" className="text-sm font-medium text-steel underline hover:text-ink">Delete<span className="sr-only"> {s.exercise}</span></button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}
