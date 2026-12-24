import { DeadliftHero } from '../features/deadlift/DeadliftHero'
import { FinalCta } from '../sections/FinalCta'
import { ProgressAnalytics } from '../sections/analytics/ProgressAnalytics'
import { ExerciseLibrary } from '../sections/library/ExerciseLibrary'
import { PersonalProgress } from '../sections/progress/PersonalProgress'
import { WorkoutTracking } from '../sections/tracking/WorkoutTracking'

export default function Home() {
  return (
    <main>
      <DeadliftHero />
      <WorkoutTracking />
      <ProgressAnalytics />
      <ExerciseLibrary />
      <PersonalProgress />
      <FinalCta />
    </main>
  )
}
