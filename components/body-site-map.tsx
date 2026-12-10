'use client'

import { SITE_DISPLAY_ORDER, SITE_LABEL } from '@/lib/dose-records'
import { type Site, daysBetween, recencyColor } from '@/lib/dose-schedule'
import { cn } from '@/lib/utils'

// Viewed as the user's own body: the screen's left is the user's left.
const SPOTS: Record<Site, [number, number]> = {
  arm_left: [74, 158],
  arm_right: [226, 158],
  abdomen_left: [128, 178],
  abdomen_right: [172, 178],
  thigh_left: [130, 262],
  thigh_right: [170, 262],
}

const FIG = 'fill-[oklch(0.93_0.04_65)] stroke-[oklch(0.82_0.06_55)] [stroke-width:2]'

type Props = {
  today: string
  lastUsedBySite: Partial<Record<Site, string>>
  candidate: Site
  selected: Site | null
  onSelect: (site: Site) => void
}

export function BodySiteMap({ today, lastUsedBySite, candidate, selected, onSelect }: Props) {
  return (
    <svg
      viewBox="0 0 300 350"
      className="block h-auto w-full max-w-[300px]"
      role="group"
      aria-label="주사 부위 몸 그림. 왼쪽이 내 왼쪽, 오른쪽이 내 오른쪽"
    >
      <rect className={FIG} x="58" y="118" width="32" height="96" rx="16" transform="rotate(10 74 122)" />
      <rect className={FIG} x="210" y="118" width="32" height="96" rx="16" transform="rotate(-10 226 122)" />
      <rect className={FIG} x="112" y="210" width="36" height="112" rx="18" />
      <rect className={FIG} x="152" y="210" width="36" height="112" rx="18" />
      <ellipse className={FIG} cx="130" cy="324" rx="22" ry="11" />
      <ellipse className={FIG} cx="170" cy="324" rx="22" ry="11" />
      <rect className={FIG} x="98" y="112" width="104" height="122" rx="46" />
      <circle className={FIG} cx="150" cy="66" r="46" />
      <path
        className="fill-[oklch(0.45_0.05_50)]"
        d="M106 58 Q112 18 150 18 Q190 18 195 60 Q180 40 150 42 Q124 40 106 58 Z"
      />
      <g className="fill-[oklch(0.25_0.02_50)]">
        <circle cx="134" cy="70" r="4.5" />
        <circle cx="166" cy="70" r="4.5" />
      </g>
      <g className="fill-white">
        <circle cx="135.5" cy="68.5" r="1.4" />
        <circle cx="167.5" cy="68.5" r="1.4" />
      </g>
      <g className="fill-[oklch(0.82_0.1_15)] opacity-75">
        <ellipse cx="122" cy="84" rx="8" ry="5" />
        <ellipse cx="178" cy="84" rx="8" ry="5" />
      </g>
      <path
        className="fill-none stroke-[oklch(0.35_0.04_40)] [stroke-linecap:round] [stroke-width:2.5]"
        d="M143 86 Q150 93 157 86"
      />

      {SITE_DISPLAY_ORDER.map((site) => {
        const [x, y] = SPOTS[site]
        const used = lastUsedBySite[site]
        const isSel = selected === site
        const isCand = candidate === site && !isSel
        return (
          <g
            key={site}
            role="button"
            tabIndex={0}
            aria-pressed={isSel}
            aria-label={`${SITE_LABEL[site]}${isCand ? ', 다음 후보' : ''}`}
            data-site={site}
            className="group cursor-pointer outline-none"
            onClick={() => onSelect(site)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onSelect(site)
              }
            }}
          >
            <circle
              cx={x}
              cy={y}
              r="14"
              style={{ fill: recencyColor(used ? daysBetween(used, today) : null) }}
              className={cn(
                'stroke-[oklch(0.6_0.04_55)] [stroke-width:2] group-hover:[stroke-width:3] group-focus-visible:stroke-ring group-focus-visible:[stroke-width:4]',
                isCand && 'stroke-primary [stroke-width:3.5]',
                isSel && 'stroke-[oklch(0.25_0.02_50)] [stroke-width:4]',
              )}
            />
            {(isCand || isSel) && (
              <circle
                cx={x}
                cy={y}
                r="5"
                className={isSel ? 'fill-[oklch(0.25_0.02_50)]' : 'fill-primary'}
              />
            )}
            <text
              x={x}
              y={y + 30}
              textAnchor="middle"
              className={cn('text-[11px] font-semibold', isCand ? 'fill-primary' : 'fill-foreground')}
            >
              {isSel ? '선택' : isCand ? '후보' : ''}
            </text>
          </g>
        )
      })}

      <g className="fill-[oklch(0.55_0.06_55)] text-[13px] font-bold">
        <text x="34" y="30" textAnchor="middle">
          왼쪽
        </text>
        <text x="266" y="30" textAnchor="middle">
          오른쪽
        </text>
      </g>
    </svg>
  )
}
