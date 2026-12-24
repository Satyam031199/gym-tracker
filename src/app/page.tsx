import { DeadliftHero } from '../features/deadlift/DeadliftHero'
import { WorkoutTracking } from '../sections/tracking/WorkoutTracking'

export default function Home() {
  return (
    <main>
      <DeadliftHero />
      <WorkoutTracking />
    </main>
  )
}
