import { Section } from '../components/Section'
import { site } from '../config/site'

export function FinalCta() {
  return (
    <>
      <Section id="get-started" title="Your next PR starts with the first set." intro="Log the weight and reps today, and build from there.">
        <a href={site.ctaHref} className="inline-flex rounded-full bg-ink px-6 py-3.5 text-[15px] font-semibold text-chalk transition-colors hover:bg-ink/85 short:py-2.5 short:text-sm">Start tracking</a>
      </Section>
      <footer className="px-6 pb-8 wide:px-12">
        <p className="mx-auto max-w-5xl border-t border-ink/20 pt-6 text-sm text-steel">{site.name}</p>
      </footer>
    </>
  )
}
