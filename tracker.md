# Project tracker

Scroll-driven deadlift landing page. Last updated: 24 December 2026.

**Status:** Part 1 (hero) is built and awaiting approval. Part 2 (remaining sections) is built on branch `feature/remaining-sections` and awaiting review.

Brief: [project.md](project.md) · Design: [design document](docs/superpowers/specs/2026-12-24-deadlift-landing-design.md)

## Part 1: Hero

### Setup
- [x] Architecture and 3D asset plan agreed
- [x] Moved from Vite to Next.js, with the hero unchanged
- [x] Local git repository
- [ ] First commit
- [ ] Linter

### 3D athlete and barbell
- [x] Free, MIT-licensed rigged athlete sourced (Microsoft Rocketbox)
- [x] Added muscle, smoother body and charcoal kit
- [x] 180 kg barbell
- [x] Deadlift animation, with feet planted and hands fixed to the bar
- [x] Compressed model with licence notice (1.96 MB)

### Scroll and scene
- [x] Pinned hero, scrubbed by scroll in both directions
- [x] Movement starts on the first scroll
- [x] Studio lighting, shadows and camera movement
- [x] Desktop and mobile layouts
- [x] Headline and call-to-action buttons
- [x] Light studio look, replacing the dark one ([design](docs/superpowers/specs/2026-12-24-light-studio-hero-design.md))
- [x] Dark mode switch in the header (light by default, choice remembered)
- [x] Text changes through the lift, ending on "180 kg. One rep. Logged."
- [x] Lazy loading and loading bar
- [x] Still image if WebGL or the model fails
- [x] Reduced-motion version

### Design review fixes (24 December 2026)
Fix before approving the hero:
- [x] Phone on its side (844×390): bar, feet and main button are cut off for the whole lift
- [x] iPad on its side (1024×768): headline and intro text overlap the left plate
- [x] Browser tests for both of those screen sizes

Improvements:
- [x] Set the headline line breaks deliberately (four lines on wide screens, two on phones)
- [ ] Reduced motion: screen reader label should not say "as you scroll"

### Checks
- [x] Lift tests: 7 passed
- [x] All unit tests, including the lift tests and the new sections: 66 passed
- [ ] Browser tests: 51 passed, 4 skipped on mobile (mouse wheel and three account tests), 1 failed. The desktop account sign-up test failed three times in a row (two 30-second timeouts, one sign-in redirect taking over 5 seconds) and passed only with a 90-second limit (32 seconds). It only visits the sign-in and log pages, which Part 2 did not change
- [ ] Find out why the desktop account sign-up test is slow and fix it. Failed runs may have left test accounts in the Neon development branch
- [x] Type check and production build
- [x] 60 fps on a laptop with Intel UHD graphics (re-measured with the light studio)
- [ ] Test on a real phone
- [ ] **Hero approved**

## Part 2: Remaining sections

Built before the hero was approved; the hero is still awaiting approval. [Design](docs/superpowers/specs/2026-12-24-remaining-sections-design.md)

- [x] Workout Tracking: log sets, reps and weights
- [x] Progress Analytics: strength, volume and personal records
- [x] Exercise Library: search and filter exercises
- [x] Personal Progress: consistency and improvements
- [x] Final call to action
- [x] Sample data, clearly labelled as sample
- [x] Tests and responsive checks for the new sections

## Part 3: Accounts and the working tracker

Next.js, with Neon for the database and sign-in. Anyone can sign up, and each person's log is private. Needs its own design before any building.

- [ ] Design agreed
- [x] Neon database, sign-in and file storage wired up (24 December 2026): sign-up and sign-in, a private set log at `/log`, private photo uploads. A working base, not the agreed design
- [ ] Custom email sender (SMTP) for sign-in emails before launch: the shared Neon sender is for development only
- [ ] Delete a person's sets, photos and muscle tags (`exercise_muscle`) when their account is deleted
- [x] Point "Start tracking" at `/log` (24 December 2026): signed-in visitors go to their log, everyone else to sign-in
- [ ] Delete the blank test page (`src/app/blank`) once there is a second real page
- [x] Body heatmap on `/log` (26 December 2026): front and back outlines shaded by sets per muscle over 7 or 30 days. A built-in list tags common lifts; a new exercise can be tagged when it is logged, or later from the card
- [ ] Body heatmap: design sign-off on the body outline, a review of the built-in muscle tags by someone who coaches, and tuning of the shading thresholds against real logs
- [ ] Weight check in the set log rejects some valid two-decimal weights (e.g. 0.07 kg) because of floating-point maths (`src/features/log/validate.ts`)

## Before launch

- [x] Product name: Level-Up
- [x] Destination for the "Start tracking" buttons: `/log`
- [ ] Athlete licence confirmed for commercial use by someone competent
- [ ] Hosting chosen and site deployed
