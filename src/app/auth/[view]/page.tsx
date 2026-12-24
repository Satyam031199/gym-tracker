import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AuthForm } from '../../../features/log/AuthForm'

const titles = { 'sign-in': 'Sign in', 'sign-up': 'Create your account' } as const
type View = keyof typeof titles
const isView = (v: string): v is View => v in titles

export async function generateMetadata({ params }: { params: Promise<{ view: string }> }): Promise<Metadata> {
  const { view } = await params
  return { title: isView(view) ? titles[view] : 'Not found' }
}

export default async function AuthPage({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params
  if (!isView(view)) notFound()
  return (
    <main className="grid min-h-svh place-items-center bg-studio px-6 py-12">
      <div className="w-full max-w-sm">
        <h1 className="display text-4xl">{titles[view]}</h1>
        <div className="mt-8"><AuthForm mode={view} /></div>
      </div>
    </main>
  )
}
