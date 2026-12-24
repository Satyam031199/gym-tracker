import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { site } from '../../../config/site'
import { AuthForm } from '../../../features/log/AuthForm'
import { ProgressAnalytics } from '../../../sections/analytics/ProgressAnalytics'
import { PersonalProgress } from '../../../sections/progress/PersonalProgress'

const views = {
  'sign-in': { title: 'Sign in', intro: 'Welcome back. Pick up where you left off and keep the numbers moving.' },
  'sign-up': { title: 'Create your account', intro: 'Log every set, see your strength build and know when you have hit a personal record.' },
} as const
type View = keyof typeof views
const isView = (v: string): v is View => v in views

export async function generateMetadata({ params }: { params: Promise<{ view: string }> }): Promise<Metadata> {
  const { view } = await params
  return { title: isView(view) ? views[view].title : 'Not found' }
}

export default async function AuthPage({ params, searchParams }: {
  params: Promise<{ view: string }>
  searchParams: Promise<{ error?: string | string[] }>
}) {
  const { view } = await params
  if (!isView(view)) notFound()
  const { title, intro } = views[view]
  // Neon Auth sends the visitor back here with ?error= when Google sign-in fails or is cancelled.
  const { error } = await searchParams
  const initialError = error ? 'Google sign-in was cancelled or did not work. Try again.' : null
  return (
    // On wide screens the page is exactly one screen tall, so there is no page scrollbar.
    <div className="bg-studio xl:grid xl:h-svh xl:grid-cols-[30rem_1fr] xl:overflow-hidden">
      <main className="flex min-h-svh flex-col px-6 py-8 sm:px-12 xl:h-svh xl:border-r xl:border-ink/10">
        <Link href="/" className="text-sm font-semibold [font-stretch:112%]">{site.name}</Link>
        <div className="my-auto w-full max-w-sm self-center py-12 xl:self-start">
          <h1 className="display text-[clamp(2.5rem,5vw,3.5rem)]">{title}</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-steel">{intro}</p>
          <div className="mt-8"><AuthForm mode={view} initialError={initialError} /></div>
        </div>
      </main>
      {/* Wide screens only. Tighter padding so the section fits beside the form; on a short screen it scrolls inside, with no visible bar. */}
      <aside aria-label="What you can track" className="hidden xl:flex xl:h-svh xl:flex-col xl:justify-center-safe xl:overflow-y-auto xl:scrollbar-none xl:[&>section]:py-10!">
        {view === 'sign-in' ? <ProgressAnalytics /> : <PersonalProgress />}
      </aside>
    </div>
  )
}
