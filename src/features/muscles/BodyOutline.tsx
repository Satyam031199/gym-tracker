import type { Muscle } from './catalogue'
import { FILL_SHADES } from '../log/ui'

// A stylised figure drawn for this app, 200 × 430 per view. Each shape is the figure's right-hand half
// (x ≥ 100) and is mirrored across the centre line, so both sides of a muscle are always the same shape.
const MIRROR = 'matrix(-1 0 0 1 200 0)'

/** The body's silhouette, behind the muscles: the gaps between muscles show it. */
const SILHOUETTE = [
  'M100 64 L112 64 Q118 74 134 76 Q154 80 158 98 L150 150 Q138 178 134 206 Q140 222 138 240 L100 246 Z', // torso
  'M140 88 Q162 90 164 120 L162 172 Q154 182 144 176 L138 120 Z', // upper arm
  'M144 170 Q160 166 165 178 Q170 212 168 250 L154 252 Q148 216 143 190 Z', // forearm
  'M100 234 L138 230 Q144 270 138 320 Q135 336 134 346 Q138 382 130 406 L112 406 Q107 376 110 346 Q103 320 103 280 Q101 256 100 252 Z', // leg
  'M112 402 L131 402 Q140 411 136 419 L110 419 Z', // foot
]
const HAND = { cx: 161, cy: 264, rx: 8, ry: 14 }

type Shape = { muscle: Muscle; d: string }

const ARMS = (upper: Muscle): Shape[] => [
  { muscle: 'side-delts', d: 'M152 84 Q163 90 163 110 Q160 116 155 114 Q157 96 152 84 Z' },
  { muscle: upper, d: 'M143 120 Q156 116 159 130 L157 166 Q151 173 146 167 L141 132 Z' },
  { muscle: 'forearms', d: 'M147 178 Q160 175 164 188 Q166 220 162 245 L155 246 Q151 214 147 192 Z' },
]

const FRONT: Shape[] = [
  { muscle: 'traps', d: 'M108 66 Q118 72 132 76 L112 76 Q108 72 108 66 Z' },
  { muscle: 'chest', d: 'M102 84 Q124 78 140 88 Q146 106 137 121 Q119 128 102 121 Z' },
  { muscle: 'front-delts', d: 'M136 80 Q148 79 151 86 Q155 100 150 114 Q145 98 136 88 Z' },
  ...ARMS('biceps'),
  { muscle: 'abs', d: 'M102 127 L121 125 Q124 168 120 205 Q111 212 102 211 Z' },
  { muscle: 'obliques', d: 'M125 128 Q141 132 144 150 Q138 178 131 202 Q127 199 124 195 Q128 160 125 128 Z' },
  { muscle: 'quads', d: 'M106 250 Q124 240 135 246 Q139 282 132 318 Q124 331 114 327 Q105 300 106 250 Z' },
  { muscle: 'calves', d: 'M116 352 Q128 347 131 361 Q131 385 126 398 L118 398 Q112 375 116 352 Z' },
]

const BACK: Shape[] = [
  { muscle: 'traps', d: 'M100 60 L110 62 Q118 73 138 79 Q124 96 113 116 L100 128 Z' },
  { muscle: 'rear-delts', d: 'M139 81 Q151 80 153 88 Q156 100 150 112 Q146 96 137 89 Z' },
  ...ARMS('triceps'),
  { muscle: 'lats', d: 'M106 132 Q122 114 141 99 Q147 128 137 157 Q127 183 117 196 Q111 170 104 150 Z' },
  { muscle: 'lower-back', d: 'M102 160 Q112 177 120 204 L121 216 L102 218 Z' },
  { muscle: 'glutes', d: 'M102 223 Q124 215 136 227 Q140 248 132 262 Q116 268 102 261 Z' },
  { muscle: 'hamstrings', d: 'M106 270 Q122 270 135 267 Q137 300 131 322 Q123 331 114 327 Q106 300 106 270 Z' },
  { muscle: 'calves', d: 'M114 342 Q128 336 133 352 Q134 372 126 390 L118 390 Q110 368 114 342 Z' },
]

type Props = {
  /** Shade level 0 to 4 for each muscle. */
  levels: Record<Muscle, number>
  /** Tooltip text for each muscle, such as "Chest: 9.5 sets". */
  titles: Record<Muscle, string>
  /** A muscle to outline, such as the one hovered in the list. */
  highlight?: Muscle | null
  onHover?: (muscle: Muscle | null) => void
}

function View({ shapes, name, levels, titles, highlight, onHover }: Props & { shapes: Shape[]; name: string }) {
  return (
    <figure className="flex flex-col items-center gap-2">
      <svg viewBox="0 0 200 430" aria-hidden className="h-auto w-full max-w-44 overflow-visible">
        <g className="fill-ink/6">
          <ellipse cx={100} cy={34} rx={19} ry={23} />
          <rect x={90} y={50} width={20} height={20} rx={4} />
          {[false, true].map((mirror) => (
            <g key={String(mirror)} transform={mirror ? MIRROR : undefined}>
              {SILHOUETTE.map((d) => <path key={d} d={d} />)}
              <ellipse {...HAND} />
            </g>
          ))}
        </g>
        {shapes.map(({ muscle, d }) => (
          <g key={muscle + d} data-muscle={muscle} data-level={levels[muscle]}
            onPointerEnter={() => onHover?.(muscle)} onPointerLeave={() => onHover?.(null)}
            className={`${FILL_SHADES[levels[muscle]]} transition-[fill,stroke] duration-300 ${highlight === muscle ? 'stroke-plate' : 'stroke-transparent'}`}
            strokeWidth={2} strokeLinejoin="round">
            <title>{titles[muscle]}</title>
            <path d={d} />
            <path d={d} transform={MIRROR} />
          </g>
        ))}
      </svg>
      <figcaption className="text-xs font-medium text-steel">{name}</figcaption>
    </figure>
  )
}

/** Front and back views side by side. Decorative to screen readers: the card's ranked list carries the same numbers. */
export function BodyOutline(props: Props) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <View {...props} shapes={FRONT} name="Front" />
      <View {...props} shapes={BACK} name="Back" />
    </div>
  )
}
