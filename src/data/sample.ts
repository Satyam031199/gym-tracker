// Illustrative sample data for the landing page. It is made up: it does not describe real users.
// Dates are UTC YYYY-MM-DD strings.

export type Muscle = 'Back' | 'Legs' | 'Chest' | 'Shoulders' | 'Arms' | 'Core'
export type Equipment = 'Barbell' | 'Dumbbell' | 'Machine' | 'Cable' | 'Bodyweight' | 'Kettlebell'
export type Exercise = { id: string; name: string; muscle: Muscle; equipment: Equipment; cue: string }
export type Week = { start: string; deadliftTopKg: number; volumeKg: number } // start is a Monday, YYYY-MM-DD
export type PersonalRecord = { date: string; exercise: string; kg: number; reps: number }
export type Improvement = { label: string; before: number; after: number; unit: 'kg' | 'reps' | 'sessions' }
export type DemoSet = { kg: number; reps: number }

export const MUSCLES: readonly Muscle[] = ['Back', 'Legs', 'Chest', 'Shoulders', 'Arms', 'Core']
export const EQUIPMENT: readonly Equipment[] = ['Barbell', 'Dumbbell', 'Machine', 'Cable', 'Bodyweight', 'Kettlebell']

export const exercises: Exercise[] = [
  { id: 'deadlift', name: 'Deadlift', muscle: 'Back', equipment: 'Barbell', cue: 'Brace, then push the floor away with the bar close to your shins.' },
  { id: 'barbell-row', name: 'Barbell row', muscle: 'Back', equipment: 'Barbell', cue: 'Hinge forward and pull the bar to your lower ribs.' },
  { id: 'pull-up', name: 'Pull-up', muscle: 'Back', equipment: 'Bodyweight', cue: 'Start from a dead hang and drive your elbows down.' },
  { id: 'seated-cable-row', name: 'Seated cable row', muscle: 'Back', equipment: 'Cable', cue: 'Keep your chest tall and squeeze your shoulder blades together.' },
  { id: 'back-squat', name: 'Back squat', muscle: 'Legs', equipment: 'Barbell', cue: 'Sit between your hips and keep your whole foot planted.' },
  { id: 'leg-press', name: 'Leg press', muscle: 'Legs', equipment: 'Machine', cue: 'Lower under control and stop before your hips lift off the pad.' },
  { id: 'romanian-deadlift', name: 'Romanian deadlift', muscle: 'Legs', equipment: 'Dumbbell', cue: 'Push your hips back until you feel your hamstrings stretch.' },
  { id: 'kettlebell-goblet-squat', name: 'Goblet squat', muscle: 'Legs', equipment: 'Kettlebell', cue: 'Hold the bell at your chest and keep your elbows inside your knees.' },
  { id: 'bench-press', name: 'Bench press', muscle: 'Chest', equipment: 'Barbell', cue: 'Set your shoulders back and lower the bar to mid-chest.' },
  { id: 'incline-dumbbell-press', name: 'Incline dumbbell press', muscle: 'Chest', equipment: 'Dumbbell', cue: 'Press up and slightly inwards without clashing the weights.' },
  { id: 'cable-fly', name: 'Cable fly', muscle: 'Chest', equipment: 'Cable', cue: 'Keep a soft bend in your elbows and hug the handles together.' },
  { id: 'press-up', name: 'Press-up', muscle: 'Chest', equipment: 'Bodyweight', cue: 'Hold a straight line from head to heels.' },
  { id: 'overhead-press', name: 'Overhead press', muscle: 'Shoulders', equipment: 'Barbell', cue: 'Squeeze your glutes and press the bar in a straight line.' },
  { id: 'lateral-raise', name: 'Lateral raise', muscle: 'Shoulders', equipment: 'Dumbbell', cue: 'Lead with your elbows and stop at shoulder height.' },
  { id: 'machine-shoulder-press', name: 'Machine shoulder press', muscle: 'Shoulders', equipment: 'Machine', cue: 'Keep your back against the pad and do not shrug.' },
  { id: 'barbell-curl', name: 'Barbell curl', muscle: 'Arms', equipment: 'Barbell', cue: 'Pin your elbows to your sides and lower slowly.' },
  { id: 'triceps-pushdown', name: 'Triceps pushdown', muscle: 'Arms', equipment: 'Cable', cue: 'Move only your forearms and finish with straight arms.' },
  { id: 'hammer-curl', name: 'Hammer curl', muscle: 'Arms', equipment: 'Dumbbell', cue: 'Keep your palms facing each other throughout.' },
  { id: 'hanging-leg-raise', name: 'Hanging leg raise', muscle: 'Core', equipment: 'Bodyweight', cue: 'Tilt your pelvis up and avoid swinging.' },
  { id: 'kettlebell-suitcase-carry', name: 'Suitcase carry', muscle: 'Core', equipment: 'Kettlebell', cue: 'Walk tall and resist leaning towards the weight.' },
]

export const weeks: Week[] = [
  { start: '2026-09-28', deadliftTopKg: 150, volumeKg: 25500 },
  { start: '2026-10-05', deadliftTopKg: 152.5, volumeKg: 26700 },
  { start: '2026-10-12', deadliftTopKg: 155, volumeKg: 27900 },
  { start: '2026-10-19', deadliftTopKg: 155, volumeKg: 24400 },
  { start: '2026-10-26', deadliftTopKg: 160, volumeKg: 29400 },
  { start: '2026-11-02', deadliftTopKg: 162.5, volumeKg: 28700 },
  { start: '2026-11-09', deadliftTopKg: 162.5, volumeKg: 30900 },
  { start: '2026-11-16', deadliftTopKg: 167.5, volumeKg: 27600 },
  { start: '2026-11-23', deadliftTopKg: 170, volumeKg: 32200 },
  { start: '2026-11-30', deadliftTopKg: 172.5, volumeKg: 33400 },
  { start: '2026-12-07', deadliftTopKg: 175, volumeKg: 34600 },
  { start: '2026-12-14', deadliftTopKg: 180, volumeKg: 29100 },
]

export const records: PersonalRecord[] = [
  { date: '2026-10-22', exercise: 'Deadlift', kg: 155, reps: 3 },
  { date: '2026-11-10', exercise: 'Back squat', kg: 130, reps: 5 },
  { date: '2026-11-19', exercise: 'Deadlift', kg: 167.5, reps: 2 },
  { date: '2026-12-01', exercise: 'Back squat', kg: 140, reps: 3 },
  { date: '2026-12-08', exercise: 'Bench press', kg: 100, reps: 1 },
  { date: '2026-12-17', exercise: 'Deadlift', kg: 180, reps: 1 },
]

export const trainingDays: string[] = [
  '2026-09-28', '2026-09-30', '2026-10-02',
  '2026-10-05', '2026-10-07', '2026-10-10',
  '2026-10-12', '2026-10-15', '2026-10-16',
  '2026-10-19', '2026-10-22',
  '2026-10-26', '2026-10-27', '2026-10-29', '2026-10-31',
  '2026-11-02', '2026-11-04', '2026-11-06',
  '2026-11-09', '2026-11-10', '2026-11-13',
  '2026-11-16', '2026-11-19', '2026-11-21',
  '2026-11-23', '2026-11-25', '2026-11-26', '2026-11-28',
  '2026-11-30', '2026-12-01', '2026-12-03', '2026-12-05',
  '2026-12-07', '2026-12-08', '2026-12-10', '2026-12-12',
  '2026-12-14', '2026-12-17', '2026-12-19',
]

// Lifts run from the starting point to the latest. Only sessions compares the first four weeks with the last four.
export const improvements: Improvement[] = [
  { label: 'Deadlift', before: 150, after: 180, unit: 'kg' },
  { label: 'Back squat', before: 120, after: 140, unit: 'kg' },
  { label: 'Bench press', before: 87.5, after: 100, unit: 'kg' },
  { label: 'Pull-ups in one set', before: 6, after: 11, unit: 'reps' },
  { label: 'Sessions in four weeks', before: 11, after: 15, unit: 'sessions' },
]

export const demoSets: DemoSet[] = [
  { kg: 100, reps: 5 },
  { kg: 140, reps: 3 },
  { kg: 160, reps: 2 },
]
