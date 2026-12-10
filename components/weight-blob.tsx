import type { BlobSize } from '@/lib/body-condition'

// Lavender pixel character (#C9B8F5) from the approved prototype, 12×10 cells.
const PIXELS = [
  '....####....',
  '..##W#####..',
  '.##W#######.',
  '###EE##EE###',
  '###EE##EE###',
  '#PP######PP#',
  '#####EE#####',
  'D##########D',
  '.D########D.',
  '..DD.DD.DD..',
]
const COLOR: Record<string, string> = { '#': '#C9B8F5', W: '#FFFFFF', E: '#2E2350', P: '#F7A8C4', D: '#A996EA' }

export const BLOB_WIDTH: Record<BlobSize, number> = { large: 26, medium: 19, small: 13 }

export function WeightBlob({ width }: { width: number }) {
  return (
    <svg
      width={width}
      height={Math.round((width * 10) / 12)}
      viewBox="0 0 12 10"
      shapeRendering="crispEdges"
      aria-hidden
      className="block"
    >
      {PIXELS.flatMap((row, y) =>
        [...row].map((ch, x) =>
          COLOR[ch] ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={COLOR[ch]} /> : null,
        ),
      )}
    </svg>
  )
}
