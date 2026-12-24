import { Section } from '../../components/Section'
import { records, weeks } from '../../data/sample'
import { formatDay } from '../../lib/dates'
import { num, RecordsTimeline, StrengthChart, VolumeChart } from './charts'

const card = 'rounded-2xl bg-chalk p-4 sm:p-6'
const heading = 'text-lg font-semibold [font-stretch:112%]'
const caption = 'mt-1 mb-4 text-sm text-steel'

export function ProgressAnalytics() {
  return (
    <Section id="analytics" title="See your strength build" intro="Your top sets, weekly volume and record lifts, charted as you train." sample>
      <div className="grid gap-4 md:grid-cols-2">
        <div className={card}>
          <h3 className={heading}>Deadlift top set</h3>
          <p className={caption}>Heaviest set each week, in kg</p>
          <StrengthChart weeks={weeks} />
        </div>
        <div className={card}>
          <h3 className={heading}>Weekly volume</h3>
          <p className={caption}>Total weight lifted each week, in kg</p>
          <VolumeChart weeks={weeks} />
        </div>
        <div className={`${card} md:col-span-2`}>
          <h3 className={heading}>Record lifts</h3>
          <p className={caption}>Milestones from the last {weeks.length} weeks, not every personal record</p>
          <div className="max-w-md">
            <RecordsTimeline records={records} />
          </div>
        </div>
      </div>
      {/* The weekly figures for screen readers, who get only a summary from each chart. */}
      <div className="sr-only">
        <table>
          <caption>Sample data by week</caption>
          <thead>
            <tr><th scope="col">Week starting</th><th scope="col">Deadlift top set (kg)</th><th scope="col">Volume (kg)</th></tr>
          </thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.start}><th scope="row">{formatDay(w.start)}</th><td>{num(w.deadliftTopKg)}</td><td>{num(w.volumeKg)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  )
}
