'use client'

import { ArrowLeftIcon } from '@phosphor-icons/react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { BodySiteMap } from '@/components/body-site-map'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LABEL_SOURCE, SITE_DISPLAY_ORDER, SITE_LABEL, formatDose, formatKoreanDate } from '@/lib/dose-records'
import {
  DOSES_MG,
  type DoseRecord,
  type Site,
  daysBetween,
  findConflict,
  summarize,
} from '@/lib/dose-schedule'
import { createClient } from '@/lib/supabase/client'
import { useToday } from '@/lib/use-today'
import { cn } from '@/lib/utils'

type Props = { records: DoseRecord[]; editing: DoseRecord | null; initialDate: string | null }

export function RecordForm(props: Props) {
  const clock = useToday()
  return (
    <main className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-4 pt-4 text-sm">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <Link href="/" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'justify-self-start')}>
          <ArrowLeftIcon />
          돌아가기
        </Link>
        <h1 className="text-[17px] font-semibold">{props.editing ? '기록 수정하기' : '투여 기록하기'}</h1>
        <span />
      </header>
      {clock ? <RecordFields {...props} today={clock.today} now={clock.now} /> : <p>불러오는 중…</p>}
    </main>
  )
}

function RecordFields({
  records,
  editing,
  initialDate,
  today,
  now,
}: Props & { today: string; now: Date }) {
  const router = useRouter()
  const others = editing ? records.filter((r) => r.id !== editing.id) : records
  const summary = summarize(others, today, now)

  const [date, setDate] = useState(() => {
    const d = editing?.doseDate ?? initialDate ?? today
    return d > today ? today : d
  })
  const [dose, setDose] = useState<number | null>(editing?.doseMg ?? summary.last?.doseMg ?? null)
  const [site, setSite] = useState<Site | null>(editing?.site ?? null)
  const [confirmNear, setConfirmNear] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { sameDay, near } = findConflict(records, date, editing?.id)
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= today
  const canSave = validDate && dose !== null && site !== null && !sameDay && !saving

  const commit = async () => {
    if (!canSave) return
    setSaving(true)
    setError(null)
    const supabase = createClient()
    const values = { dose_date: date, dose_mg: dose, site }
    // .select() so an update that matched no row (already deleted) is not taken as saved.
    const { data, error } = editing
      ? await supabase.from('dose_records').update(values).eq('id', editing.id).select('id')
      : await supabase.from('dose_records').insert(values).select('id')
    if (error || data.length === 0) {
      setError(
        !error
          ? '고칠 기록을 찾지 못했어요. 이미 지워졌을 수 있으니 홈에서 다시 확인해 주세요.'
          : error.code === '23505'
            ? `${formatKoreanDate(date)}에는 이미 기록이 있어요. 홈 캘린더에서 그 기록을 수정해 주세요.`
            : '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.',
      )
      setSaving(false)
      setConfirmNear(false)
      return
    }
    router.push(`/?date=${date}`)
    router.refresh()
  }

  const onSave = () => {
    if (near && !confirmNear) {
      setConfirmNear(true)
      return
    }
    void commit()
  }

  const lastUsed = site ? summary.lastUsedBySite[site] : undefined

  return (
    <>
      <div className="grid gap-1.5">
        <Label htmlFor="dose-date">투여한 날짜</Label>
        <Input
          id="dose-date"
          type="date"
          max={today}
          required
          value={date}
          onChange={(e) => {
            setDate(e.target.value > today ? today : e.target.value)
            setConfirmNear(false)
          }}
        />
        <span className="text-xs text-muted-foreground">
          지난 투여도 날짜를 바꿔서 넣을 수 있어요. 미래 날짜는 고를 수 없어요.
        </span>
      </div>

      <div className="grid gap-1.5" role="group" aria-labelledby="dose-label">
        <span id="dose-label" className="text-sm font-medium">
          용량
        </span>
        <div className="grid grid-cols-3 gap-2">
          {DOSES_MG.map((mg) => (
            <Button
              key={mg}
              type="button"
              variant={dose === mg ? 'default' : 'outline'}
              size="lg"
              aria-pressed={dose === mg}
              onClick={() => {
                setDose(mg)
                setConfirmNear(false)
              }}
            >
              {formatDose(mg)}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid gap-1.5" role="group" aria-labelledby="site-label">
        <span id="site-label" className="text-sm font-medium">
          부위
        </span>
        <div className="flex flex-col items-center gap-1 rounded-3xl bg-[oklch(0.975_0.015_80)] px-2 pt-3.5 pb-2.5">
          <BodySiteMap
            today={today}
            lastUsedBySite={summary.lastUsedBySite}
            candidate={summary.candidateSite}
            selected={site}
            onSelect={setSite}
          />
          <div className="flex w-full flex-col gap-1.5 px-3 text-xs text-muted-foreground">
            <div className="h-2.5 rounded-full bg-[linear-gradient(90deg,oklch(0.68_0.17_25),oklch(0.78_0.15_85),oklch(0.88_0.13_145))]" />
            <div className="flex justify-between">
              <span>방금 맞음</span>
              <span>오래됨 · 안 맞음</span>
            </div>
          </div>
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {site ? (
              <>
                선택한 부위: <b className="text-foreground">{SITE_LABEL[site]}</b> ·{' '}
                {lastUsed
                  ? `${formatKoreanDate(lastUsed)}, ${daysBetween(lastUsed, today)}일 전에 맞음`
                  : '아직 안 맞음'}
              </>
            ) : (
              '그림의 동그라미를 눌러 부위를 고르세요'
            )}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {SITE_DISPLAY_ORDER.map((s) => {
            const used = summary.lastUsedBySite[s]
            const isCand = summary.candidateSite === s
            const isSel = site === s
            return (
              <button
                key={s}
                type="button"
                aria-pressed={isSel}
                onClick={() => setSite(s)}
                className={cn(
                  'flex min-h-[58px] flex-col gap-0.5 border bg-background p-2.5 text-left',
                  isCand && !isSel && 'border-2 border-primary',
                  isSel && 'border-primary bg-primary text-primary-foreground',
                )}
              >
                <span className="flex items-center justify-between gap-1">
                  <span className="font-semibold whitespace-nowrap">{SITE_LABEL[s]}</span>
                  {isCand ? (
                    <Badge>다음 후보</Badge>
                  ) : used && used === summary.last?.doseDate ? (
                    <Badge variant="outline">최근</Badge>
                  ) : null}
                </span>
                <span className={cn('text-xs', isSel ? 'opacity-85' : 'text-muted-foreground')}>
                  {used ? `마지막 ${formatKoreanDate(used)}` : '아직 안 맞음'}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {sameDay && (
        <Alert className="border-l-4 border-l-amber-500">
          <AlertTitle>{formatKoreanDate(date)}에는 이미 기록이 있어요</AlertTitle>
          <AlertDescription>
            {formatDose(sameDay.doseMg)}, {SITE_LABEL[sameDay.site]}. 그 기록을 고치려면 홈 캘린더에서 날짜를 눌러
            수정해 주세요.
          </AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive" className="border-l-4 border-l-destructive">
          <AlertTitle>{error}</AlertTitle>
        </Alert>
      )}

      {!sameDay && near && confirmNear ? (
        <Alert variant="destructive" className="border-l-4 border-l-destructive">
          <AlertTitle>
            {formatKoreanDate(near.doseDate)} 투여와 {Math.abs(daysBetween(near.doseDate, date))}일밖에 떨어져 있지
            않아요
          </AlertTitle>
          <AlertDescription>
            제품설명서에서는 두 번의 투여 사이에 최소 3일(72시간)을 두도록 안내해요. 날짜를 다시 확인해 주세요.
            <p className="mt-1 text-xs text-muted-foreground">{LABEL_SOURCE}</p>
            <div className="mt-2 flex gap-2">
              <Button variant="outline" onClick={() => setConfirmNear(false)} disabled={saving}>
                취소
              </Button>
              <Button variant="destructive" onClick={() => void commit()} disabled={saving}>
                {saving ? '저장하는 중…' : '그래도 저장'}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      ) : (
        <div className="sticky bottom-0 border-t bg-background pt-3 pb-4">
          <Button size="lg" className="h-auto min-h-10 w-full whitespace-normal" disabled={!canSave} onClick={onSave}>
            {saving
              ? '저장하는 중…'
              : dose !== null && site !== null && !sameDay
                ? `${formatKoreanDate(date)} · ${formatDose(dose)} · ${SITE_LABEL[site]} ${editing ? '수정 저장' : '기록하기'}`
                : sameDay
                  ? '기록하기'
                  : '용량과 부위를 골라 주세요'}
          </Button>
        </div>
      )}
    </>
  )
}
