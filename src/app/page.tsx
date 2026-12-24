import { DeadliftHero } from '../features/deadlift/DeadliftHero'
import { ProgressAnalytics } from '../sections/analytics/ProgressAnalytics'
import { WorkoutTracking } from '../sections/tracking/WorkoutTracking'

export default function Home() {
  return (
    <main>
      <DeadliftHero />
      <WorkoutTracking />
      <ProgressAnalytics />
    </main>
  )
}
