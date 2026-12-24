# Remaining Landing Sections Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the five sections after the hero (Workout Tracking, Progress Analytics, Exercise Library, Personal Progress, Final CTA), driven by one labelled sample dataset.

**Architecture:** Pure logic (sample data, logger reducer, chart scales, library filter, calendar grid) lives in small TypeScript modules tested with Vitest. Each section is a React component in `src/sections/<name>/` using a shared `Section` shell. Reveal motion is CSS-only (`animation-timeline: view()`), so nothing touches the hero's ScrollTrigger.

**Tech Stack:** Next.js 16.5 (read `node_modules/next/dist/docs/` before writing Next-specific code, per AGENTS.md), React 19, Tailwind 4 tokens in `src/app/globals.css`, hand-written SVG charts, Vitest, Playwright.

**Spec:** [docs/superpowers/specs/2026-12-24-remaining-sections-design.md](../specs/2026-12-24-remaining-sections-design.md)

## Global Constraints

- Every figure comes from `src/data/sample.ts`; each data section shows a visible "Sample data" label.
- No testimonials, user counts or ratings.
- Colours only through the existing tokens (`ink`, `steel`, `studio`, `chalk`, `plate`); plate red is the only accent. Must read correctly with `<html data-theme="dark">`.
- No new runtime dependencies. No chart library.
- No motion under `prefers-reduced-motion: reduce`; content is visible without JavaScript.
- Nothing cut off or overlapping at 844×390 and 1024×768, nor on the existing desktop (1440×810) and mobile (Pixel 7) projects; no horizontal scroll.
- British English in all copy. "Start tracking" buttons use `site.ctaHref`.
- Load the `dataviz` skill before writing any chart code (Task 3).
- Dates in logic are handled as UTC `YYYY-MM-DD` strings, never local `Date` arithmetic.

## Review Focus

1. **Clocks change inside the sample range (25 October 2026).** The calendar must still give 7 days per column and no duplicated or missing date. Test in Task 5.
2. **Empty logger fields.** `Number('')` is `0`, so the shared `parseSetInput` would accept a blank weight as 0 kg. The demo must reject blank weight or reps. Test in Task 2.
3. **Library search with nothing found, or stray spaces and capitals.** A query of `"  ROW "` matches rows, and no matches shows a "No exercises match" message rather than an empty panel. Tests in Task 4.
4. **Pressing Enter in the logger.** Submitting the form adds the set; it must not reload the page or scroll to the top. Browser test in Task 6.
5. **Dark mode charts.** Axis text and lines must not vanish against the dark studio colour. Browser test in Task 6.

---

### Task 1: Sample dataset

**Files:**
- Create: `src/data/sample.ts`
- Test: `tests/sample.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type Muscle = 'Back' | 'Legs' | 'Chest' | 'Shoulders' | 'Arms' | 'Core'
  export type Equipment = 'Barbell' | 'Dumbbell' | 'Machine' | 'Cable' | 'Bodyweight' | 'Kettlebell'
  export type Exercise = { id: string; name: string; muscle: Muscle; equipment: Equipment; cue: string }
  export type Week = { start: string; deadliftTopKg: number; volumeKg: number } // start is a Monday, YYYY-MM-DD
  export type PersonalRecord = { date: string; exercise: string; kg: number; reps: number }
  export type Improvement = { label: string; before: number; after: number; unit: 'kg' | 'reps' | 'sessions' }
  export type DemoSet = { kg: number; reps: number }
  export const MUSCLES: readonly Muscle[]; export const EQUIPMENT: readonly Equipment[]
  export const exercises: Exercise[]
  export const weeks: Week[]
  export const records: PersonalRecord[]
  export const trainingDays: string[]
  export const improvements: Improvement[]
  export const demoSets: DemoSet[] // pre-filled rows in the logger
  ```

- [ ] **Step 1: Write the failing tests** in `tests/sample.test.ts`:
  - `weeks` has 12 entries; `weeks[0].start === '2026-09-28'`; each start is 7 days after the previous (UTC); `weeks[11].start === '2026-12-14'`.
  - `deadliftTopKg` never decreases and `weeks[11].deadliftTopKg === 180`; every `volumeKg > deadliftTopKg`.
  - The heaviest deadlift in `records` is `{ kg: 180, reps: 1 }`, dated within the last week.
  - `trainingDays` is sorted, has no duplicates, lies between `2026-09-28` and `2026-12-20`, and contains every `records[i].date`.
  - `exercises` has 20 entries with unique ids, includes `id: 'deadlift'`, and every `muscle`/`equipment` is in `MUSCLES`/`EQUIPMENT`. Each muscle group has at least one exercise.
  - The `improvements` entry labelled `'Deadlift'` has `after === 180`.

- [ ] **Step 2: Run** `npx vitest run tests/sample.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Write `src/data/sample.ts`** with realistic figures: deadlift from about 150 to 180 kg over 12 weeks; three or four sessions a week with a few missed days; four to six records across deadlift, squat and bench. Add a header comment saying this is illustrative sample data, not real users.
- [ ] **Step 4: Run** `npx vitest run tests/sample.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `git add src/data/sample.ts tests/sample.test.ts && git commit -m "Add sample dataset for landing sections"`

### Task 2: Section shell and Workout Tracking

**Files:**
- Create: `src/components/Section.tsx`, `src/sections/tracking/log.ts`, `src/sections/tracking/WorkoutTracking.tsx`
- Modify: `src/app/globals.css` (add `.reveal`), `src/app/page.tsx` (replace the placeholder `<section>` with the sections)
- Test: `tests/tracking-log.test.ts`

**Interfaces:**
- Consumes: `demoSets`, `DemoSet` from Task 1; `parseSetInput` from `src/features/log/validate.ts`; class names from `src/features/log/ui.ts`.
- Produces:
  ```ts
  // src/components/Section.tsx
  export function Section(props: { id: string; title: string; intro: string; sample?: boolean; children: React.ReactNode }): JSX.Element
  // <section id aria-labelledby={`${id}-title`} className="reveal ...">, h2 with that id, and when sample is true a small "Sample data" label (text exactly "Sample data")
  // src/sections/tracking/log.ts
  export type LoggedSet = DemoSet & { id: number; done: boolean }
  export type LogAction = { type: 'add'; set: DemoSet } | { type: 'toggle'; id: number } | { type: 'remove'; id: number }
  export function initialLog(): LoggedSet[]
  export function logReducer(state: LoggedSet[], action: LogAction): LoggedSet[]
  export function parseDemoSet(kg: string, reps: string): DemoSet | { error: string }
  ```

- [ ] **Step 1: Write the failing tests** in `tests/tracking-log.test.ts`:
  - `initialLog()` returns `demoSets` with ids 1..n and `done: false`.
  - `add` appends with an id one higher than the current maximum (also after a `remove`); `toggle` flips only that set's `done`; `remove` drops only that set; an unknown id leaves the state unchanged (`toBe` the same array).
  - `parseDemoSet('180', '1')` gives `{ kg: 180, reps: 1 }`; `parseDemoSet(' 182.5 ', '3')` gives `{ kg: 182.5, reps: 3 }`.
  - `parseDemoSet('', '5')`, `parseDemoSet('100', '')`, `parseDemoSet('1.234', '5')`, `parseDemoSet('100', '2.5')` each return `{ error }`.
- [ ] **Step 2: Run** `npx vitest run tests/tracking-log.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `log.ts`.** `parseDemoSet` rejects blank strings after trimming, then delegates to `parseSetInput` with exercise `'Deadlift'`, so the rules match the real `/log`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Build `Section` and `WorkoutTracking`.** WorkoutTracking is a client component (`'use client'`) that uses `useReducer(logReducer, undefined, initialLog)`. It shows a card for "Deadlift" listing sets: set number, kg, reps, a tick button (`aria-pressed`, label "Mark set N done") and remove (label "Remove set N"). Below that is a form with weight and reps fields (`inputMode="decimal"` / `"numeric"`) and an "Add set" button. The form's submit calls `preventDefault`, and the error shows in a `role="alert"` paragraph. Section `id="tracking"`, title "Log a set in seconds", plus a one-line intro. Add the note "Try it. Nothing is saved." `sample` is true.
- [ ] **Step 6: Add `.reveal` to `globals.css`** inside `@media (prefers-reduced-motion: no-preference) { @supports (animation-timeline: view()) { ... } }`. Use a fade and a 24px rise with `animation-timeline: view(); animation-range: entry 0% entry 40%`. Outside that block, `.reveal` has no styles.
- [ ] **Step 7: Wire `page.tsx`**: `<DeadliftHero />` then `<WorkoutTracking />` (later tasks append their sections). Run `npm run typecheck`. Expected: no errors. Run `npm run dev`, open `/` and confirm that adding, ticking and removing sets works in both themes.
- [ ] **Step 8: Commit** `git add src/components/Section.tsx src/sections/tracking tests/tracking-log.test.ts src/app/globals.css src/app/page.tsx && git commit -m "Add workout tracking section"`

### Task 3: Progress Analytics

Load the `dataviz` skill before Step 3. Follow its form, colour and accessibility guidance within the token constraint: data in `ink`, the highlight or personal record in `plate`, and the grid in `ink` at low opacity.

**Files:**
- Create: `src/sections/analytics/scale.ts`, `src/sections/analytics/charts.tsx`, `src/sections/analytics/ProgressAnalytics.tsx`
- Modify: `src/app/page.tsx`
- Test: `tests/analytics-scale.test.ts`

**Interfaces:**
- Consumes: `weeks`, `records` from Task 1; `Section` from Task 2.
- Produces:
  ```ts
  export function linearScale(domain: [number, number], range: [number, number]): (v: number) => number
  export function niceTicks(min: number, max: number, count: number): number[]
  ```

- [ ] **Step 1: Write the failing tests:**
  - `linearScale([0, 100], [200, 0])(25) === 150`. Also test inverted ranges and a zero-width domain, which returns the midpoint of the range rather than `NaN`.
  - `niceTicks(150, 180, 4)` equals `[150, 160, 170, 180]`; `niceTicks(0, 23000, 5)` gives round steps (1, 2 or 5 × 10ⁿ) that cover the range, all finite.
- [ ] **Step 2: Run** `npx vitest run tests/analytics-scale.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `scale.ts`.**
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Build the three charts** in `charts.tsx`:
  - `StrengthChart`: line of `deadliftTopKg` by week, with the final point marked in plate red and labelled "180 kg".
  - `VolumeChart`: bars of `volumeKg` by week.
  - `RecordsTimeline`: records along a date axis, each labelled with exercise and kg × reps.

  Each chart is an SVG with a `viewBox` that scales to its container, uses `role="img"` and an `aria-label` summarising the trend (for example "Deadlift top set rose from 150 kg to 180 kg over 12 weeks"), and draws strokes and text with `currentColor` or token variables. Then build `ProgressAnalytics` with `id="analytics"`, the title "See your strength build" and `sample` set to true. It shows the charts in a grid that stacks on narrow screens.
- [ ] **Step 6: Add to `page.tsx`.** Run `npm run typecheck`, then check in the dev server, in light and dark, at desktop and 844×390.
- [ ] **Step 7: Commit** `git add src/sections/analytics tests/analytics-scale.test.ts src/app/page.tsx && git commit -m "Add progress analytics section"`

### Task 4: Exercise Library

**Files:**
- Create: `src/sections/library/filter.ts`, `src/sections/library/ExerciseLibrary.tsx`
- Modify: `src/app/page.tsx`
- Test: `tests/library-filter.test.ts`

**Interfaces:**
- Consumes: `exercises`, `MUSCLES`, `EQUIPMENT`, `Exercise`, `Muscle`, `Equipment` from Task 1.
- Produces:
  ```ts
  export type LibraryFilter = { query: string; muscle: Muscle | null; equipment: Equipment | null }
  export function filterExercises(list: Exercise[], f: LibraryFilter): Exercise[]
  export function pickSelected(results: Exercise[], selectedId: string | null): Exercise | null
  ```

- [ ] **Step 1: Write the failing tests:**
  - An empty filter returns all 20 in the original order.
  - The query `'  ROW '` returns only exercises whose name contains "row", ignoring case.
  - `muscle: 'Legs'` and `equipment: 'Barbell'` combine (AND).
  - A query with no match returns `[]`.
  - `pickSelected` returns the selected exercise when it's in the results, otherwise the first result, and returns `null` for empty results.
- [ ] **Step 2: Run** `npx vitest run tests/library-filter.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `filter.ts`.**
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Build `ExerciseLibrary`** as a client component:
  - A search input labelled "Search exercises".
  - Two rows of filter chips, buttons with `aria-pressed`: "All" plus `MUSCLES`, and "All" plus `EQUIPMENT`.
  - A results list of buttons, with the selected one marked `aria-current="true"`.
  - A detail panel showing the name, muscle, equipment and cue.
  - With no results, show "No exercises match. Try a different search." and hide the detail panel.

  The section has `id="library"` and the title "Every lift, explained", with `sample` set to true. On phones the detail panel sits below the list.
- [ ] **Step 6: Add to `page.tsx`.** Run `npm run typecheck`, then check by keyboard only (Tab, Enter, Space) in the dev server.
- [ ] **Step 7: Commit** `git add src/sections/library tests/library-filter.test.ts src/app/page.tsx && git commit -m "Add exercise library section"`

### Task 5: Personal Progress

**Files:**
- Create: `src/sections/progress/calendar.ts`, `src/sections/progress/PersonalProgress.tsx`
- Modify: `src/app/page.tsx`
- Test: `tests/progress-calendar.test.ts`

**Interfaces:**
- Consumes: `weeks`, `trainingDays`, `improvements` from Task 1; `Section` from Task 2.
- Produces:
  ```ts
  export type Day = { date: string; trained: boolean }
  export function calendarWeeks(firstMonday: string, weekCount: number, trained: string[]): Day[][] // one inner array per week, Monday first
  export function streakStats(trained: string[]): { sessions: number; longestWeeklyRun: number } // longestWeeklyRun: most consecutive weeks with at least 3 sessions
  ```

- [ ] **Step 1: Write the failing tests:**
  - `calendarWeeks('2026-09-28', 12, trainingDays)` gives 12 weeks of 7 days each. The first date is `'2026-09-28'` and the last is `'2026-12-20'`. All 84 dates are unique and consecutive, including across 25 October 2026. The number of trained days equals `trainingDays.length`.
  - A trained date outside the range is ignored.
  - For `streakStats`, `sessions` equals `trainingDays.length`. Add one hand-built case: three weeks with 3, 3 and 2 sessions gives a `longestWeeklyRun` of 2.
- [ ] **Step 2: Run** `npx vitest run tests/progress-calendar.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `calendar.ts`** using `Date.UTC` and `toISOString().slice(0, 10)`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Build `PersonalProgress`.** `id="progress"`, title "Show up. See it add up.", with `sample` set to true.
  - A calendar grid with weeks as columns and Monday to Sunday as rows. Trained days are filled `ink`; the others are `ink/10`. Each day has an `aria-label` such as "Mon 28 Sep: trained" or "Mon 28 Sep: rest". The grid as a whole has `role="img"` and a summary label giving the sessions in 12 weeks.
  - Two stat tiles from `streakStats`.
  - An "Then and now" list from `improvements`, showing before → after with the unit. The gain is in plate red.
- [ ] **Step 6: Add to `page.tsx`.** Run `npm run typecheck`, then check in the dev server at 844×390 that the grid fits without horizontal scroll.
- [ ] **Step 7: Commit** `git add src/sections/progress tests/progress-calendar.test.ts src/app/page.tsx && git commit -m "Add personal progress section"`

### Task 6: Final CTA, browser checks and tracker

**Files:**
- Create: `src/sections/FinalCta.tsx`, `tests/browser/sections.spec.ts`
- Modify: `src/app/page.tsx`, `tracker.md`

**Interfaces:**
- Consumes: all sections; `site` from `src/config/site.ts`.

- [ ] **Step 1: Build `FinalCta`.** It uses `Section` with no sample label, `id="get-started"`, the headline "Your next PR starts with the first set." and a "Start tracking" button using `site.ctaHref`, in the hero's button style. Add a simple footer line with `site.name`. Append it to `page.tsx`.
- [ ] **Step 2: Write `tests/browser/sections.spec.ts`.** It runs in both existing projects, plus a `describe` block for each extra viewport using `test.use({ viewport })` at 844×390 and 1024×768. Tests:
  - `each section is reachable and labelled`: scroll each of `#tracking`, `#analytics`, `#library`, `#progress` and `#get-started` into view. Each heading is visible and fits within the viewport width. Exactly four "Sample data" labels exist.
  - `no horizontal scroll`: `document.documentElement.scrollWidth <= innerWidth`.
  - `logger adds, ticks and removes`: enter 185 and 1, then press Enter. A new row appears, `scrollY` is unchanged and there's no navigation. Tick it, check `aria-pressed="true"`, then remove it. A blank weight shows the alert.
  - `library search and empty state`: typing "row" shows only matching names; typing "zzz" shows "No exercises match".
  - `dark mode keeps charts visible`: run `localStorage.setItem('theme','dark')` and reload. The computed `color` of the strength chart SVG differs from the computed background colour of `<html>`.
  - `reduced motion shows sections without animation`: with `page.emulateMedia({ reducedMotion: 'reduce' })`, the `animation-name` computed for every `.reveal` is `none`, and the computed opacity is `1`.
  - `no console errors` across the page, using the `problems` collector pattern from `hero.spec.ts`.
- [ ] **Step 3: Run** `npm run test:browser`. Expected: all new tests and the existing hero and account tests pass, apart from the existing mobile wheel skip. Fix any failures before moving on.
- [ ] **Step 4: Run** `npm test`, `npm run typecheck` and `npm run build` in parallel. Expected: all pass. Take screenshots of each section at desktop and 844×390, in light and dark, for the user.
- [ ] **Step 5: Update `tracker.md`.** Tick the Part 2 items that are done, record the test counts, set "Last updated" and the Status line, and keep the note that the hero is still awaiting approval.
- [ ] **Step 6: Commit** `git add src/sections/FinalCta.tsx tests/browser/sections.spec.ts src/app/page.tsx tracker.md && git commit -m "Add final call to action and section browser tests"`
