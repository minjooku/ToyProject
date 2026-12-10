'use client'

import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { BLOB_WIDTH, WeightBlob } from '@/components/weight-blob'
import { type BodyCondition, blobSize, firstWeight } from '@/lib/body-condition'
import { formatDose } from '@/lib/dose-records'
import { type DoseRecord, formatDate, parseDate } from '@/lib/dose-schedule'
import { cn } from '@/lib/utils'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

type Props = {
  records: DoseRecord[]
  conditions: BodyCondition[]
  today: string
  nextDate: string | null
  selected: string | null
  initialMonth: string
  onSelect: (date: string) => void
}

/** Month grid of dose and body condition days. Built by hand because each day carries its own marks. */
export function DoseCalendar({ records, conditions, today, nextDate, selected, initialMonth, onSelect }: Props) {
  const [month, setMonth] = useState(() => {
    const d = parseDate(initialMonth)
    return { y: d.getFullYear(), m: d.getMonth() }
  })
  const move = (delta: number) =>
    setMonth(({ y, m }) => {
      const d = new Date(y, m + delta, 1)
      return { y: d.getFullYear(), m: d.getMonth() }
    })

  const byDate = new Map(records.map((r) => [r.doseDate, r]))
  const conditionByDate = new Map(conditions.map((c) => [c.date, c]))
  const baseKg = firstWeight(conditions)
  const leading = new Date(month.y, month.m, 1).getDay()
  const days = new Date(month.y, month.m + 1, 0).getDate()

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="icon" aria-label="이전 달" onClick={() => move(-1)}>
          <CaretLeftIcon />
        </Button>
        <h2 className="text-[15px] font-semibold" aria-live="polite">
          {month.y}년 {month.m + 1}월
        </h2>
        <Button variant="ghost" size="icon" aria-label="다음 달" onClick={() => move(1)}>
          <CaretRightIcon />
        </Button>
      </div>
      <div className="grid grid-cols-7 text-center text-xs text-muted-foreground" aria-hidden>
        {WEEKDAYS.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {Array.from({ length: leading }, (_, i) => (
          <span key={`pad-${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const date = formatDate(new Date(month.y, month.m, i + 1))
          const record = byDate.get(date)
          const isNext = date === nextDate && !record
          const condition = conditionByDate.get(date)
          const size = condition?.weightKg != null && baseKg !== null ? blobSize(baseKg, condition.weightKg) : null
          return (
            <button
              key={date}
              type="button"
              data-date={date}
              aria-pressed={selected === date}
              aria-label={`${month.m + 1}월 ${i + 1}일${record ? `, ${formatDose(record.doseMg)} 투여` : ''}${isNext ? ', 다음 투여 예정일' : ''}${condition?.weightKg != null ? `, 체중 ${condition.weightKg.toFixed(1)}kg` : condition ? ', 몸 상태 기록' : ''}${date === today ? ', 오늘' : ''}`}
              onClick={() => onSelect(date)}
              className={cn(
                'flex min-h-[52px] flex-col items-center gap-0.5 rounded-xl border border-transparent px-0.5 py-1 text-[13px]',
                date > today && 'text-muted-foreground',
                isNext && 'border-dashed border-primary',
                selected === date && 'bg-accent',
              )}
            >
              <span className={cn(date === today && 'rounded-full bg-primary px-1.5 text-primary-foreground')}>
                {i + 1}
              </span>
              {record && (
                <span className="rounded-full bg-primary/10 px-1.5 text-[10px] font-bold text-primary">
                  {formatDose(record.doseMg)}
                </span>
              )}
              {size ? (
                <span data-testid="weight-blob" data-size={size} className="flex h-[22px] items-end">
                  <WeightBlob width={BLOB_WIDTH[size]} />
                </span>
              ) : (
                condition && <i data-testid="condition-dot" className="size-1.5 rounded-full bg-emerald-600" />
              )}
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <i className="inline-block size-2.5 rounded-full border border-primary bg-primary/10" />
          투여한 날
        </span>
        <span className="flex items-center gap-1">
          <i className="inline-block size-2.5 rounded-sm border border-dashed border-primary" />
          다음 투여 예정일
        </span>
        <span className="flex items-center gap-1">
          <i className="inline-block size-2.5 rounded-full bg-primary" />
          오늘
        </span>
        <span className="flex items-center gap-1">
          <i className="inline-block size-1.5 rounded-full bg-emerald-600" />
          몸 상태 기록
        </span>
        {baseKg !== null && (
          <span className="flex items-center gap-1">
            <span className="flex items-end gap-0.5">
              <WeightBlob width={16} />
              <WeightBlob width={11} />
              <WeightBlob width={8} />
            </span>
            체중 기록 (첫 기록 {baseKg.toFixed(1)}kg 기준)
          </span>
        )}
      </div>
    </div>
  )
}
