import { exerciseKey } from '../log/history'

/** The muscles the body heatmap shades. */
export const MUSCLES = [
  'chest', 'front-delts', 'side-delts', 'rear-delts', 'biceps', 'triceps', 'forearms', 'abs',
  'obliques', 'traps', 'lats', 'lower-back', 'glutes', 'quads', 'hamstrings', 'calves',
] as const
export type Muscle = (typeof MUSCLES)[number]

export const MUSCLE_LABELS: Record<Muscle, string> = {
  chest: 'Chest', 'front-delts': 'Front shoulders', 'side-delts': 'Side shoulders', 'rear-delts': 'Rear shoulders',
  biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms', abs: 'Abs', obliques: 'Obliques', traps: 'Traps',
  lats: 'Lats', 'lower-back': 'Lower back', glutes: 'Glutes', quads: 'Quads', hamstrings: 'Hamstrings', calves: 'Calves',
}

export const isMuscle = (v: unknown): v is Muscle => typeof v === 'string' && (MUSCLES as readonly string[]).includes(v)

/** Main muscles count a set in full; supporting muscles count half of it. */
export type MuscleTag = { primary: Muscle[]; secondary: Muscle[] }

const tag = (primary: Muscle[], secondary: Muscle[] = []): MuscleTag => ({ primary, secondary })

// A starting list, not an authority: check it with someone who coaches. Names are matched through exerciseKey,
// so case and spacing don't matter. Each line lists a lift and the other names people log it under.
const LIST: [string[], MuscleTag][] = [
  [['deadlift', 'conventional deadlift'], tag(['glutes', 'hamstrings', 'lower-back'], ['quads', 'traps', 'forearms', 'lats'])],
  [['sumo deadlift'], tag(['glutes', 'quads', 'hamstrings'], ['lower-back', 'traps', 'forearms'])],
  [['romanian deadlift', 'rdl', 'stiff leg deadlift', 'stiff-legged deadlift'], tag(['hamstrings', 'glutes'], ['lower-back', 'forearms'])],
  [['trap bar deadlift', 'hex bar deadlift'], tag(['quads', 'glutes'], ['hamstrings', 'lower-back', 'traps', 'forearms'])],
  [['back squat', 'squat', 'barbell squat', 'high bar squat', 'low bar squat'], tag(['quads', 'glutes'], ['hamstrings', 'lower-back', 'abs'])],
  [['front squat'], tag(['quads'], ['glutes', 'abs', 'lower-back'])],
  [['goblet squat'], tag(['quads', 'glutes'], ['abs'])],
  [['leg press'], tag(['quads', 'glutes'], ['hamstrings'])],
  [['hack squat'], tag(['quads'], ['glutes'])],
  [['bulgarian split squat', 'split squat'], tag(['quads', 'glutes'], ['hamstrings'])],
  [['lunge', 'lunges', 'walking lunge', 'walking lunges'], tag(['quads', 'glutes'], ['hamstrings'])],
  [['leg extension', 'leg extensions'], tag(['quads'])],
  [['leg curl', 'leg curls', 'lying leg curl', 'seated leg curl', 'hamstring curl'], tag(['hamstrings'])],
  [['hip thrust', 'barbell hip thrust', 'glute bridge'], tag(['glutes'], ['hamstrings'])],
  [['calf raise', 'calf raises', 'standing calf raise', 'seated calf raise'], tag(['calves'])],
  [['bench press', 'bench', 'barbell bench press', 'flat bench press'], tag(['chest'], ['triceps', 'front-delts'])],
  [['incline bench press', 'incline bench', 'incline dumbbell press'], tag(['chest', 'front-delts'], ['triceps'])],
  [['dumbbell bench press', 'dumbbell press', 'db bench press', 'db press'], tag(['chest'], ['triceps', 'front-delts'])],
  [['close grip bench press', 'close-grip bench press'], tag(['triceps', 'chest'], ['front-delts'])],
  [['chest fly', 'dumbbell fly', 'cable fly', 'pec deck'], tag(['chest'], ['front-delts'])],
  [['push-up', 'push-ups', 'push up', 'push ups', 'pushup', 'pushups'], tag(['chest'], ['triceps', 'front-delts', 'abs'])],
  [['dip', 'dips', 'chest dip', 'chest dips'], tag(['chest', 'triceps'], ['front-delts'])],
  [['overhead press', 'ohp', 'military press', 'standing press', 'shoulder press', 'barbell overhead press'], tag(['front-delts'], ['side-delts', 'triceps', 'abs'])],
  [['dumbbell shoulder press', 'seated dumbbell press', 'arnold press'], tag(['front-delts'], ['side-delts', 'triceps'])],
  [['lateral raise', 'lateral raises', 'side raise', 'side raises'], tag(['side-delts'])],
  [['rear delt fly', 'reverse fly', 'face pull', 'face pulls'], tag(['rear-delts'], ['traps'])],
  [['pull-up', 'pull-ups', 'pull up', 'pull ups', 'pullup', 'pullups'], tag(['lats'], ['biceps', 'rear-delts', 'forearms'])],
  [['chin-up', 'chin-ups', 'chin up', 'chin ups', 'chinup', 'chinups'], tag(['lats', 'biceps'], ['forearms'])],
  [['lat pulldown', 'lat pull-down', 'pulldown'], tag(['lats'], ['biceps', 'rear-delts'])],
  [['barbell row', 'bent over row', 'bent-over row', 'pendlay row'], tag(['lats', 'traps'], ['rear-delts', 'biceps', 'lower-back'])],
  [['dumbbell row', 'one arm dumbbell row', 'db row'], tag(['lats'], ['traps', 'rear-delts', 'biceps'])],
  [['seated cable row', 'cable row', 'seated row'], tag(['lats', 'traps'], ['rear-delts', 'biceps'])],
  [['shrug', 'shrugs', 'barbell shrug', 'dumbbell shrug'], tag(['traps'], ['forearms'])],
  [['bicep curl', 'bicep curls', 'biceps curl', 'barbell curl', 'dumbbell curl', 'curl', 'curls'], tag(['biceps'], ['forearms'])],
  [['hammer curl', 'hammer curls'], tag(['biceps', 'forearms'])],
  [['tricep pushdown', 'triceps pushdown', 'tricep extension', 'triceps extension', 'skull crusher', 'skull crushers'], tag(['triceps'])],
  [['wrist curl', 'wrist curls', 'farmer carry', 'farmers carry', "farmer's walk", 'farmers walk'], tag(['forearms'], ['traps'])],
  [['plank', 'crunch', 'crunches', 'sit-up', 'sit-ups', 'hanging leg raise', 'leg raise', 'ab wheel'], tag(['abs'], ['obliques'])],
  [['russian twist', 'side plank', 'cable woodchop', 'woodchop'], tag(['obliques'], ['abs'])],
  [['back extension', 'back extensions', 'hyperextension', 'good morning', 'good mornings'], tag(['lower-back', 'hamstrings'], ['glutes'])],
]

export const BUILT_IN: Record<string, MuscleTag> = Object.fromEntries(
  LIST.flatMap(([names, t]) => names.map((name) => [exerciseKey(name), t])),
)

/** Tags the user has saved, keyed by exerciseKey. */
export type UserTags = Record<string, MuscleTag>

/** The user's own tag first, then the built-in one. Undefined when neither knows the name. */
export function resolveTag(name: string, userTags: UserTags = {}): MuscleTag | undefined {
  const key = exerciseKey(name)
  return userTags[key] ?? BUILT_IN[key]
}

/**
 * Reads a tag from form fields named `primary` and `secondary` (repeated, one muscle each).
 * Unknown values are dropped, a muscle picked as both counts as main, and no main muscles means no tag.
 */
export function parseTag(form: FormData): MuscleTag | undefined {
  const primary = [...new Set(form.getAll('primary').filter(isMuscle))]
  const secondary = [...new Set(form.getAll('secondary').filter(isMuscle))].filter((m) => !primary.includes(m))
  return primary.length ? { primary, secondary } : undefined
}
