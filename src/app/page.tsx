import { site } from '../config/site'
import { DeadliftHero } from '../features/deadlift/DeadliftHero'
import { FinalCta } from '../sections/FinalCta'
import { ProgressAnalytics } from '../sections/analytics/ProgressAnalytics'
import { ExerciseLibrary } from '../sections/library/ExerciseLibrary'
import { PersonalProgress } from '../sections/progress/PersonalProgress'
import { WorkoutTracking } from '../sections/tracking/WorkoutTracking'

export default function Home() {
  return (
    <>
      <main>
        <DeadliftHero />
        <WorkoutTracking />
        <ProgressAnalytics />
        <ExerciseLibrary />
        <PersonalProgress />
        <FinalCta />
      </main>
      <footer className="px-6 pb-8 wide:px-12">
        <p className="mx-auto max-w-5xl border-t border-ink/20 pt-6 text-sm text-steel">{site.name}</p>
      </footer>
    </>
  )
}
