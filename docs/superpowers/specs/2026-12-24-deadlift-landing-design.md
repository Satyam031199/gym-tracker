# Scroll-driven deadlift landing page

## Context

`project.md` asks for a premium landing page for a gym tracking product. Its centrepiece is a realistic 3D male athlete whose deadlift is scrubbed by scroll, in both directions. The folder contains only that brief: no code, no 3D model, no git repository.

**Constraint:** no budget and no Blender. The brief prefers a pre-animated Blender GLB, so the plan replaces that step with a scripted one that still produces a standard skinned, animated GLB.

**Decided with the user:** use the free Rocketbox athlete, build the hero first, and stop for a visual review before the other sections.

**Scope:** landing page only. No accounts, backend or working tracker.

## Approach

**Athlete:** Microsoft Rocketbox `Sports_Male_04`, MIT licence. Confirmed so far: binary FBX, an 81-bone high-detail mesh, 3 spine bones, full legs and 3 joints per finger, 2K colour/normal/specular maps for body and head.

**Honest limit:** he should look like a good game character, not a film-quality human. If the review shows he isn't good enough, we stop and reconsider rather than hide it.

**Alternatives set aside**
- Paid athlete: best realism, but no budget.
- Page with an empty model slot: safe, but no hero to judge.
- Mixamo: needs an Adobe login, and whether serving its files from a website is allowed is unclear.

**Stack (my call):** Vite, React 19.3, TypeScript, React Three Fiber 9, drei 10, three, GSAP with `@gsap/react`, Tailwind 4. A single static page doesn't need Next.js. Peer ranges for React, three, Fiber and drei were checked and are compatible.

## Part 1: Hero (stop for review at the end)

### 1. Project setup
- Scaffold Vite in `c:\PLS\gym-tracker`, keeping `project.md`. Pin exact versions.
- Save this design to `docs/superpowers/specs/2026-12-24-deadlift-landing-design.md`.
- Run `git init` locally. No remote and no push. Commit only if the user asks.

### 2. Asset build: `scripts/athlete/` → `public/models/deadlift.glb`
One command, `npm run build:athlete`. Raw downloads go in a git-ignored `assets-src/`.
- **Fetch** the FBX, six textures and `LICENSE.md` from a pinned Rocketbox commit.
- **Convert** with three's `FBXLoader`, keep only the high-detail mesh and normalise to metres. If FBX parsing fails in Node, run the same step in headless Chrome.
- **Bulk up** by moving vertices outwards according to bone weights (shoulders, upper back, arms, thighs). Bones are not scaled, because that distorts child joints.
- **Restyle** the kit to charcoal by masking the top and shorts in the texture. Convert the specular map to roughness.
- **Barbell** generated in code: 2.2 m bar, 450 mm plates, knurling as a normal map. Loaded to 180 kg (20 kg bar; per side 3 × 25 kg and 1 × 5 kg).
- **Bake** the lift (below) to one clip named `Deadlift`, including the barbell's own track.
- **Compress** with meshopt and WebP. Target under 4 MB. Avoid Draco, because its decoder loads from a third-party CDN by default.

### 3. The lift: `scripts/athlete/deadlift/`
Pure, testable functions of progress from 0 to 1.
- **Feet:** ankles and toes are fixed in world space. Leg angles are solved from the pelvis down to them, so feet cannot slide.
- **Pelvis and spine:** smooth authored curves for hip height, hip travel and torso angle. The back stays neutral and the neck follows the torso.
- **Hands:** move from the athlete's sides to the bar. From the grip onwards, the bar's position drives the hands. Fingers close around the shaft.
- **Bar:** travels almost vertically over mid-foot and must clear shins and knees.

| Scroll | Phase |
|---|---|
| 0–16% | Hip hinge, starting on the first scroll |
| 16–34% | Knees bend, hands reach the bar |
| 34–42% | Grip closes, slack pulled out |
| 42–65% | Bar leaves the floor, passes the knees |
| 65–94% | Hips drive through to lockout |
| 94–100% | Lockout held, then the pin releases |

### 4. Scene and scroll: `src/features/deadlift/`
- `DeadliftHero.tsx`: pinned section, copy and lazy loading of the scene.
- `useDeadliftScroll.ts`: the only owner of ScrollTrigger. Writes progress to a ref, never to React state. Uses numeric `scrub` for smoothing and cleans up through `useGSAP`.
- `scene/DeadliftCanvas.tsx`, `Athlete.tsx`, `StudioLighting.tsx`, `CameraRig.tsx`: `Athlete` sets the clip time from the ref and clamps just short of the end, so lockout cannot wrap back to frame 0.
- Rendering on demand only, capped pixel ratio, a single shadow-casting light and locally defined studio lights. No drei environment presets, as those download from a CDN.
- `SceneFallback.tsx`: a still image rendered from the real scene, shown for WebGL failure, lost context or a failed model load. Loading state shows real progress.
- **Reduced motion:** no pin and no scrub. Shows the lockout pose with the full copy.
- **Mobile:** tighter camera framing with the whole bar visible, stable viewport units, lower shadow resolution.

### 5. Review stop
Send screenshots at 0, 20, 40, 50, 70, 90 and 100% on desktop and mobile, plus the local URL. **Part 2 does not start until the user is happy with the athlete.**

## Part 2: Remaining sections

`src/sections/`, sharing small components from `src/components/`:
1. **Workout Tracking:** a set logger visitors can use (weight, reps, tick off a set).
2. **Progress Analytics:** strength, volume and personal-record charts in SVG. Load the `dataviz` skill first.
3. **Exercise Library:** searchable and filterable list with a detail view.
4. **Personal Progress:** consistency calendar and improvements.
5. **Final CTA.**

**Visual direction:** near-black and charcoal, white type, generous space. The one accent is the red of a 25 kg plate, which also appears on the bar, so page and scene share a colour. Fonts are self-hosted.

**Content rules:** demo figures come from one consistent sample dataset (`src/data/sample.ts`) and are labelled as sample data. No invented testimonials, user counts or ratings.

**Needed from the user before launch:** product name and CTA destination. Until then, both are placeholders in `src/config/site.ts`.

## Verification

Keep checks quick: run independent ones in parallel, and aim for about a minute per script. Do not skip or thin out checks to achieve that.

**Lift maths (Vitest, test-first), sampled across the baked clip including between keyframes**
- Feet move less than 2 mm.
- After the grip, each palm stays within 5 mm of its point on the bar.
- Bar never goes below its resting height or passes through shins or thighs.
- Knees and elbows stay within human range; no joint jumps between samples.

**Asset:** GLB loads, contains the `Deadlift` clip, meets the size target and ships with the MIT notice.

**Browser (Playwright with installed Chrome), desktop and mobile in parallel**
- The same scroll position gives the same pose scrolling down and up.
- Pin releases cleanly with no layout jump; resize mid-scroll does not reset it.
- Reduced motion, WebGL disabled and failed model download each show the right state.
- No leftover ScrollTriggers after unmount and no console errors.

**By eye:** inspect every review screenshot for creasing at hips and shoulders, finger grip, foot contact and lighting. Tests cannot judge realism.

**Performance:** measure frame rate and React re-renders while scrolling. Report the measured numbers and the device used. Headless results do not prove performance on a real phone, so the user should try one.

**Final:** type check, lint and production build all pass.

## Risks

| Risk | Response |
|---|---|
| Body creases badly in the deep hinge | Add corrective shapes in the bake; show the result at the review |
| Athlete looks too game-like | Adjust lighting, camera and skin material first; then the user decides |
| Better model bought later | Page and scroll code stay; the lift must be re-fitted to the new skeleton |
| Licence | Keep the MIT notice with the model. Someone competent should confirm licensing before commercial launch |
