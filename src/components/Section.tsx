/** Shared shell for the landing sections below the hero. */
export function Section({ id, title, intro, sample, children }: { id: string; title: string; intro: string; sample?: boolean; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="reveal px-6 py-20 wide:px-12 lg:py-28 short:py-12">
      <div className="mx-auto max-w-5xl">
        {sample && <p data-sample-label className="mb-4 inline-block rounded-full border border-ink/30 px-3 py-1 text-xs font-medium text-steel">Sample data</p>}
        <h2 id={`${id}-title`} className="display text-[clamp(2rem,5vw,4rem)]">{title}</h2>
        <p className="mt-5 max-w-[34rem] text-[15px] leading-relaxed text-balance text-steel lg:text-lg short:mt-3 short:text-sm">{intro}</p>
        <div className="mt-10 short:mt-6">{children}</div>
      </div>
    </section>
  )
}
