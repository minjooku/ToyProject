import { cn } from '@/lib/utils'

// 12x12 pixel grid. A body, E bottom shade, B eyes and mouth, C cheeks, D highlight.
const PIXELS = [
  '............',
  '....AAAA....',
  '..AAAAAAAA..',
  '.AADAAAAAAA.',
  '.ADAAAAAAAA.',
  'AAABBAABBAAA',
  'AAABBAABBAAA',
  'ACCAAAAAACCA',
  'AAAAABBAAAAA',
  'EAAAAAAAAAAE',
  '.EAAAAAAAAE.',
  '..EE.EE.EE..',
]

/** Default periwinkle palette. Other colorways live in public/mascot/. */
const PALETTE: Record<string, string> = {
  A: '#AFBDF9',
  E: '#8E9DEE',
  B: '#1E2457',
  C: '#F9A8CB',
  D: '#FFFFFF',
}

// Merge horizontal runs of the same color so the SVG stays small.
const RECTS = PIXELS.flatMap((row, y) => {
  const runs: { x: number; y: number; w: number; fill: string }[] = []
  let x = 0
  while (x < row.length) {
    const ch = row[x]
    let w = 1
    while (row[x + w] === ch) w++
    if (PALETTE[ch]) runs.push({ x, y, w, fill: PALETTE[ch] })
    x += w
  }
  return runs
})

/** 말랑이, the app's pixel mascot. Decorative by default; pass a label to expose it. */
export function Malang({ className, label }: { className?: string; label?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className={cn('size-12 shrink-0', className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {RECTS.map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </svg>
  )
}
