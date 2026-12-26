import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '../../lib/auth/server'
import { site } from '../../config/site'
import { listHistory, listSets } from '../../features/log/sets'
import { sampleLog, sampleToday } from '../../data/sample'
import { londonToday } from '../../lib/dates'
import { streakStats } from '../../sections/progress/calendar'
import { ActivityCalendar } from '../../features/log/ActivityCalendar'
import { ExerciseProgressChart } from '../../features/log/ExerciseProgressChart'
import { activityStart, exerciseProgress, lastTimes, trainedDays, VOLUME_WEEKS, weeklyVolume } from '../../features/log/history'
import { WeeklyVolumeChart } from '../../features/log/WeeklyVolumeChart'
import { CountUp } from '../../features/log/CountUp'
import { LogSetDialog } from '../../features/log/LogSetDialog'
import { SignOutButton } from '../../features/log/SignOutButton'
import { BodyHeatmap } from '../../features/muscles/BodyHeatmap'
import { listTags } from '../../features/muscles/tags'
import { removeSet } from './actions'

export const metadata: Metadata = { title: 'Your log' }

const card = 'rounded-2xl bg-chalk/70 p-5 sm:p-6'
const heading = 'text-lg font-semibold font-stretch-112%'
const caption = 'mt-1 mb-5 text-sm text-steel'

/** How many recent sets the list shows. */
const SET_LIMIT = 50

const when = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/London' })

export default async function LogPage() {
  // The proxy redirects signed-out visitors, but the page checks again: the proxy is not the security boundary.
  const { data: session } = await auth.getSession()
  if (!session?.user) redirect('/auth/sign-in')
  const [sets, history, tags] = await Promise.all([listSets(session.user.id, SET_LIMIT), listHistory(session.user.id), listTags(session.user.id)])

  // Until someone logs a set, the dashboard shows a labelled sample so they can see what it will do.
  const sample = history.length === 0
  const log = sample ? sampleLog : history
  const today = sample ? sampleToday : londonToday()
  // The totals and the activity calendar cover the calendar's year; the progress chart can reach back further.
  const year = log.filter((s) => s.date >= activityStart(today))
  const days = trainedDays(year)
  const exercises = exerciseProgress(log)
  const stats = [
    { label: 'Training days', value: days.length },
    { label: 'Sets logged', value: year.length },
    { label: 'Longest run of weeks with 3 or more sessions', value: streakStats(days).longestWeeklyRun },
  ]

  return (
    <main className="min-h-svh bg-studio px-6 py-6 wide:px-12">
      <header className="flex items-center justify-between">
        <Link href="/" className="text-[15px] font-semibold tracking-tight font-stretch-112%">{site.name}</Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-steel sm:inline">{session.user.email}</span>
          <SignOutButton />
        </div>
      </header>

      {/* On very wide screens the page widens so Activity and Progress can sit side by side;
          the calendar gets the larger share because it needs about 770px before it scrolls. */}
      <div className="mx-auto mt-10 max-w-5xl 2xl:max-w-[100rem]">
        {/* Everything rises in on load, one block after another; --i sets each block's place in the order. */}
        <div className="rise flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="display text-5xl">Your log</h1>
            <p className="mt-3 text-steel">The last 12 months of training.</p>
          </div>
          <LogSetDialog exercises={exerciseProgress(history).map((e) => e.name)} lastTimes={lastTimes(history)} tags={tags} />
        </div>
        {sample && <p data-sample-label className="rise mt-4 inline-block rounded-full border border-ink/30 px-3 py-1 text-xs font-medium text-steel">Sample data: log your first set to see your own</p>}

        <dl className="mt-8 grid gap-4 sm:grid-cols-3">
          {stats.map((stat, i) => (
            <div key={stat.label} className={`${card} rise flex flex-col justify-between`} style={{ '--i': i + 1 } as React.CSSProperties}>
              <dt className="text-sm text-steel">{stat.label}</dt>
              <dd className="num mt-2 text-4xl font-semibold font-stretch-112%"><CountUp value={stat.value} delay={150 + i * 70} /></dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 grid grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <section className={`${card} rise`} style={{ '--i': 4 } as React.CSSProperties} aria-labelledby="activity">
            <h2 id="activity" className={heading}>Activity</h2>
            <p className={caption}>Every square is a day. The darker it is, the more sets you logged. Pick a day to see what you did.</p>
            <ActivityCalendar key={sample ? 'sample' : 'mine'} today={today} sets={year} />
          </section>

          <section className={`${card} rise flex flex-col`} style={{ '--i': 5 } as React.CSSProperties} aria-labelledby="progress">
            <h2 id="progress" className={heading}>Progress</h2>
            <p className={caption}>Your heaviest set each week you trained it, in kg</p>
            <ExerciseProgressChart key={sample ? 'sample' : 'mine'} exercises={exercises} today={today} />
          </section>
        </div>

        {/* Volume comes first so on phones it sits above the list. On wide screens the volume card sets the row's height:
            contain-size stops the list from adding to it, so Recent sets stretches to match and scrolls inside. */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className={`${card} rise`} style={{ '--i': 6 } as React.CSSProperties} aria-labelledby="volume">
          <h2 id="volume" className={heading}>Weekly volume</h2>
          <p className={caption}>Weight × reps, added up for each week, in kg. The last {VOLUME_WEEKS} weeks.</p>
          <WeeklyVolumeChart key={sample ? 'sample' : 'mine'} weeks={weeklyVolume(log, today)} />
        </section>

        <section className={`${card} rise flex flex-col lg:contain-size`} style={{ '--i': 7 } as React.CSSProperties} aria-labelledby="recent">
          <h2 id="recent" className={heading}>Recent sets</h2>
          {sets.length === 0 ? <p className="mt-3 text-steel">No sets yet. Use Log a set to add your first.</p> : <>
            <p className="mt-1 text-sm text-steel">{sets.length === SET_LIMIT ? `Your latest ${SET_LIMIT}, newest first.` : 'Newest first.'}</p>
            {/* Focusable so the list can be scrolled from the keyboard. Relative, so the sr-only labels in its buttons
                (absolutely positioned) scroll and clip with the list instead of stretching the page below it. */}
            <ul tabIndex={0} aria-labelledby="recent" className="relative mt-2 max-h-112 min-h-0 divide-y divide-ink/10 overflow-y-auto overscroll-contain pr-2 lg:max-h-none lg:flex-1">
              {sets.map((s) => (
                <li key={s.id} data-set className="flex items-center gap-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{s.exercise}</p>
                    <p className="num text-sm text-steel">{s.weightKg} kg × {s.reps} · {when.format(s.loggedAt)}</p>
                  </div>
                  <form action={removeSet}>
                    <input type="hidden" name="id" value={s.id} />
                    <button type="submit" className="text-sm font-medium text-steel underline hover:text-ink">Delete<span className="sr-only"> {s.exercise}</span></button>
                  </form>
                </li>
              ))}
            </ul>
          </>}
        </section>
        </div>

        <section className={`${card} rise mt-4`} style={{ '--i': 8 } as React.CSSProperties} aria-labelledby="muscles">
          <h2 id="muscles" className={heading}>Muscles</h2>
          <p className={caption}>The darker a muscle, the more sets worked it. A main muscle counts a set in full, a supporting muscle counts half. Hover a muscle to see its count.</p>
          {/* The sample log only uses built-in exercises, so it needs no tags and offers no tagging. */}
          <BodyHeatmap key={sample ? 'sample' : 'mine'} sets={log} today={today} tags={sample ? {} : tags} canTag={!sample} />
        </section>
      </div>
    </main>
  )
}
