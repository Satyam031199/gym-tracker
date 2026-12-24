import { DeadliftHero } from '../features/deadlift/DeadliftHero'

export default function Home() {
  return (
    <main>
      <DeadliftHero />
      <section className="grid min-h-svh place-items-center bg-studio px-6 text-steel">The remaining sections follow once the hero is approved.</section>
    </main>
  )
}
