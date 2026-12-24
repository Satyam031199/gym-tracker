# Remaining landing sections

Approved 24 December 2026. Replaces "Part 2: Remaining sections" in the [original design](2026-12-24-deadlift-landing-design.md) and follows the [light studio hero](2026-12-24-light-studio-hero-design.md).

**Why:** sell the product. After the lift, show visitors what tracking will feel like so "Start tracking" is the obvious next step.

**Started before hero approval**, at the user's request. If the hero's look changes, these sections may need adjusting.

## Approaches

- **Planned product with sample data (chosen):** show analytics, library and consistency as they are intended to work, every figure labelled as sample. Trade-off: the page promises features Part 3 must deliver.
- **Only what works today:** limit the page to logging sets, matching `/log`. Honest but thin, and weaker than the brief asks for.

## Sections

In `src/sections/`, sharing small components from `src/components/`, rendered after the hero in `src/app/page.tsx` (replacing the placeholder section).

1. **Workout Tracking:** a set logger visitors can use: weight, reps, tick off a set. Client-side only; nothing saved, resets on reload.
2. **Progress Analytics:** three SVG charts: deadlift strength over 12 weeks, weekly volume, personal-record timeline. Load the `dataviz` skill before writing chart code. No chart library.
3. **Exercise Library:** about 20 exercises, searchable and filterable by muscle group and equipment, with a detail panel.
4. **Personal Progress:** training-day calendar (one square per day) plus a few "then and now" improvements.
5. **Final call to action:** one headline and the "Start tracking" button, using the placeholder `site.ctaHref`.

## Rules

- **Sample data:** one consistent dataset in `src/data/sample.ts`, agreeing with the hero's 180 kg single. Each section carries a visible "Sample data" label.
- **No invented social proof:** no testimonials, user counts or ratings.
- **Look:** light palette by default, plate red as the only accent, and correct in dark mode via the existing theme variables. Charts readable in both themes.
- **Motion:** gentle reveal on entering view; none with reduced motion. Must not interfere with the hero's pinned ScrollTrigger.
- **Accessibility:** charts have text alternatives; logger and library work by keyboard; semantic headings.
- **Responsive:** phone portrait, phone landscape (844×390), tablet (1024×768) and desktop, with nothing cut off or overlapping.

## Checks

- Unit tests (Vitest) for the logic: sample-data consistency, library search/filter, logger state, chart scaling.
- Browser tests (Playwright) for the sections at the four screen sizes, both themes, and reduced motion. Existing hero tests still pass.
- Type check and production build.

## Left to the builder

Copy wording, exact exercise list, chart styling within the `dataviz` guidance, and component breakdown.
