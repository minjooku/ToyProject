'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { DoseCalendar } from '@/components/dose-calendar'
import { DoseDoneNotice, DoseNotice } from '@/components/dose-notice'
import { LogoutButton } from '@/components/logout-button'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { type BodyCondition, conditionSummary, escalationRecap } from '@/lib/body-condition'
import { SITE_LABEL, formatDose, formatKoreanDate } from '@/lib/dose-records'
import { type DoseRecord, type DoseSummary, daysBetween, summarize } from '@/lib/dose-schedule'
import { createClient } from '@/lib/supabase/client'
import { useToday } from '@/lib/use-today'
import { cn } from '@/lib/utils'

type Props = { email: string; records: DoseRecord[]; conditions: BodyCondition[]; focusDate: string | null }

export function HomeScreen({ email, records, conditions, focusDate }: Props) {
  const clock = useToday()

  return (
    <main className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-4 pt-4 text-sm">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">투여 기록</h1>
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-xs text-muted-foreground">{email}</span>
          <LogoutButton />
        </div>
      </header>
      {clock ? (
        <HomeBody
          records={records}
          conditions={conditions}
          today={clock.today}
          now={clock.now}
          focusDate={focusDate}
        />
      ) : (
        <p className="text-muted-foreground">불러오는 중…</p>
      )}
    </main>
  )
}

function HomeBody({
  records,
  conditions,
  today,
  now,
  focusDate,
}: {
  records: DoseRecord[]
  conditions: BodyCondition[]
  today: string
  now: Date
  focusDate: string | null
}) {
  const summary = summarize(records, today, now)
  const [selected, setSelected] = useState<string | null>(focusDate)

  return (
    <>
      {summary.notice ? (
        <DoseNotice
          notice={summary.notice}
          recap={summary.notice.kind === 'escalation' ? escalationRecap(records, conditions) : null}
        />
      ) : (
        summary.roundDone && summary.nextDate && <DoseDoneNotice nextDate={summary.nextDate} />
      )}

      <Card>
        <CardContent className="flex flex-col gap-3">
          <DoseCalendar
            records={records}
            conditions={conditions}
            today={today}
            nextDate={summary.nextDate}
            selected={selected}
            initialMonth={focusDate ?? today}
            onSelect={(date) => setSelected((cur) => (cur === date ? null : date))}
          />
          {selected && (
            <DayDetail
              key={selected}
              date={selected}
              record={records.find((r) => r.doseDate === selected) ?? null}
              today={today}
              nextDate={summary.nextDate}
              onDeleted={() => setSelected(null)}
            />
          )}
          {selected && selected <= today && (
            <ConditionDetail date={selected} condition={conditions.find((c) => c.date === selected) ?? null} />
          )}
        </CardContent>
      </Card>

      <SummaryStats summary={summary} today={today} />

      <div className="sticky bottom-0 border-t bg-background pt-3 pb-4">
        <Link
          href={summary.roundDone ? '/record' : `/record?date=${today}`}
          className={cn(buttonVariants({ size: 'lg' }), 'w-full')}
        >
          {summary.roundDone ? '다른 날짜 투여 기록하기' : '오늘 투여 기록하기'}
        </Link>
      </div>
    </>
  )
}

function DayDetail({
  date,
  record,
  today,
  nextDate,
  onDeleted,
}: {
  date: string
  record: DoseRecord | null
  today: string
  nextDate: string | null
  onDeleted: () => void
}) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const remove = async () => {
    if (!record) return
    setDeleting(true)
    setError(null)
    const { data, error } = await createClient().from('dose_records').delete().eq('id', record.id).select('id')
    if (error || data.length === 0) {
      setError(error ? '지우지 못했어요. 잠시 뒤 다시 시도해 주세요.' : '이미 지워진 기록이에요.')
      router.refresh()
      setDeleting(false)
      return
    }
    onDeleted()
    router.refresh()
  }

  const box = 'flex flex-col gap-2 rounded-xl border bg-card p-3'

  if (record) {
    return (
      <section className={box} aria-label={`${formatKoreanDate(date)} 기록`}>
        <div className="flex items-center justify-between">
          <strong>{formatKoreanDate(date)}</strong>
          <Badge variant="outline">{formatDose(record.doseMg)}</Badge>
        </div>
        <p>{SITE_LABEL[record.site]}에 투여했어요.</p>
        {error && <p role="alert" className="text-destructive">{error}</p>}
        {confirming ? (
          <>
            <p>
              <b>이 기록을 지울까요?</b> 지우면 되돌릴 수 없고, 다음 투여일과 부위 후보가 다시 계산돼요.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setConfirming(false)} disabled={deleting}>
                취소
              </Button>
              <Button variant="destructive" onClick={remove} disabled={deleting}>
                {deleting ? '지우는 중…' : '지우기'}
              </Button>
            </div>
          </>
        ) : (
          <div className="flex gap-2">
            <Link href={`/record?id=${record.id}`} className={buttonVariants({ variant: 'outline' })}>
              수정
            </Link>
            <Button variant="destructive" onClick={() => setConfirming(true)}>
              지우기
            </Button>
          </div>
        )}
      </section>
    )
  }

  if (date > today) {
    return (
      <section className={box}>
        <strong>{formatKoreanDate(date)}</strong>
        <p className="text-muted-foreground">
          {date === nextDate ? '다음 투여 예정일이에요. ' : ''}미래 날짜는 기록할 수 없어요.
        </p>
      </section>
    )
  }

  return (
    <section className={box}>
      <strong>{formatKoreanDate(date)}</strong>
      <p className="text-muted-foreground">이날 기록이 없어요.</p>
      <div>
        <Link href={`/record?date=${date}`} className={buttonVariants({ variant: 'outline' })}>
          이 날짜로 기록하기
        </Link>
      </div>
    </section>
  )
}

function ConditionDetail({ date, condition }: { date: string; condition: BodyCondition | null }) {
  return (
    <section
      className="flex flex-col gap-2 border border-l-4 border-l-emerald-600 bg-card p-3"
      aria-label={`${formatKoreanDate(date)} 몸 상태`}
    >
      <strong>{formatKoreanDate(date)} 몸 상태</strong>
      {condition ? (
        <p className="flex flex-wrap gap-x-3 gap-y-1">
          {conditionSummary(condition).map((part) => (
            <span key={part}>{part}</span>
          ))}
        </p>
      ) : (
        <p className="text-muted-foreground">이날 몸 상태 기록이 없어요.</p>
      )}
      <div>
        <Link href={`/condition?date=${date}`} className={buttonVariants({ variant: 'outline' })}>
          {condition ? '몸 상태 수정' : '이 날짜로 몸 상태 기록하기'}
        </Link>
      </div>
    </section>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 bg-card p-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <b className="text-base font-semibold">{value}</b>
      {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
    </div>
  )
}

function SummaryStats({ summary, today }: { summary: DoseSummary; today: string }) {
  const { last, nextDate, roundDone, candidateSite } = summary
  const grid = 'grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border'

  if (!last || !nextDate) {
    return (
      <section className={grid} aria-label="투여 상태 요약">
        <Stat label="다음 투여일" value="—" sub="첫 기록 후 계산돼요" />
        <Stat label="이번 회차" value="—" sub="기록 없음" />
        <Stat label="현재 용량" value="—" />
        <Stat label="최근 부위" value="—" />
      </section>
    )
  }

  const dd = daysBetween(today, nextDate)
  const dLabel = dd > 0 ? `D-${dd}` : dd === 0 ? '오늘' : `${-dd}일 지남`

  return (
    <section className={grid} aria-label="투여 상태 요약">
      <Stat label="다음 투여일" value={formatKoreanDate(nextDate)} sub={dLabel} />
      <Stat
        label="이번 회차"
        value={roundDone ? '투여 완료' : '아직 안 맞음'}
        sub={
          roundDone ? (
            <Badge variant="outline" className="text-emerald-700">
              완료
            </Badge>
          ) : (
            <Badge variant="outline">미완료</Badge>
          )
        }
      />
      <Stat label="현재 용량" value={formatDose(last.doseMg)} sub={`${formatKoreanDate(last.doseDate)} 기록`} />
      <Stat label="최근 부위" value={SITE_LABEL[last.site]} sub={`다음 후보: ${SITE_LABEL[candidateSite]}`} />
    </section>
  )
}
