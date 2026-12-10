'use client'

import { ArrowLeftIcon, MinusIcon, PlusIcon } from '@phosphor-icons/react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  type BodyCondition,
  GI_LABEL,
  GI_SYMPTOMS,
  type GiSymptom,
  ML_PER_CUP,
  SITE_REACTIONS,
  SITE_REACTION_LABEL,
  type SiteReaction,
  previousWeight,
} from '@/lib/body-condition'
import { formatKoreanDate } from '@/lib/dose-records'
import { createClient } from '@/lib/supabase/client'
import { useToday } from '@/lib/use-today'
import { cn } from '@/lib/utils'

type Props = { conditions: BodyCondition[]; initialDate: string | null }

export function ConditionForm({ conditions, initialDate }: Props) {
  const clock = useToday()
  const [date, setDate] = useState<string | null>(null)
  const today = clock?.today
  const current = today ? (date ?? (initialDate && initialDate <= today ? initialDate : today)) : null
  const existing = current ? (conditions.find((c) => c.date === current) ?? null) : null

  return (
    <main className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-4 pt-4 text-sm">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <Link href="/" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'justify-self-start')}>
          <ArrowLeftIcon />
          돌아가기
        </Link>
        <h1 className="text-[17px] font-semibold">{existing ? '몸 상태 수정하기' : '몸 상태 기록하기'}</h1>
        <span />
      </header>
      {today && current ? (
        <>
          <div className="grid gap-1.5">
            <Label htmlFor="condition-date">날짜</Label>
            <Input
              id="condition-date"
              type="date"
              max={today}
              required
              value={current}
              onChange={(e) => {
                if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) setDate(e.target.value > today ? today : e.target.value)
              }}
            />
            <span className="text-xs text-muted-foreground">모든 항목은 비워 둬도 돼요. 있었던 것만 골라 주세요.</span>
          </div>
          {/* Remount per date so the fields load that date's record. */}
          <ConditionFields
            key={current}
            date={current}
            existing={existing}
            baseWeight={previousWeight(conditions, current)}
          />
        </>
      ) : (
        <p>불러오는 중…</p>
      )}
    </main>
  )
}

const round1 = (n: number) => Math.round(n * 10) / 10

function ConditionFields({
  date,
  existing,
  baseWeight,
}: {
  date: string
  existing: BodyCondition | null
  baseWeight: number | null
}) {
  const router = useRouter()
  const [weight, setWeight] = useState<number | null>(existing?.weightKg ?? null)
  const [weightText, setWeightText] = useState('')
  const [water, setWater] = useState(existing?.waterCups ?? 0)
  const [gi, setGi] = useState<GiSymptom[]>(existing?.giSymptoms ?? [])
  const [reactions, setReactions] = useState<SiteReaction[]>(existing?.siteReactions ?? [])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const typedWeight = weightText.trim() === '' ? null : Number(weightText)
  const typedInvalid = typedWeight !== null && !(typedWeight >= 20 && typedWeight <= 300)
  const effectiveWeight = weight ?? (typedInvalid ? null : typedWeight === null ? null : round1(typedWeight))
  const empty = effectiveWeight === null && water === 0 && gi.length === 0 && reactions.length === 0
  const removing = empty && existing !== null

  const step = (delta: number) => setWeight((w) => round1((w ?? baseWeight!) + delta))

  const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value])

  const save = async () => {
    if (saving || typedInvalid || (empty && !existing)) return
    setSaving(true)
    setError(null)
    const supabase = createClient()
    const values = {
      record_date: date,
      weight_kg: effectiveWeight,
      water_cups: water || null,
      // Keep the label's display order regardless of tap order.
      gi_symptoms: GI_SYMPTOMS.filter((s) => gi.includes(s)),
      site_reactions: SITE_REACTIONS.filter((s) => reactions.includes(s)),
    }
    const table = supabase.from('body_condition_records')
    // .select() so a write that matched no row (deleted elsewhere) is not taken as saved.
    const { data, error } = removing
      ? await table.delete().eq('id', existing.id).select('id')
      : existing
        ? await table.update(values).eq('id', existing.id).select('id')
        : await table.insert(values).select('id')
    if (error || data.length === 0) {
      setError(
        !error
          ? '고칠 기록을 찾지 못했어요. 이미 지워졌을 수 있으니 홈에서 다시 확인해 주세요.'
          : error.code === '23505'
            ? `${formatKoreanDate(date)}에는 이미 몸 상태 기록이 있어요. 홈에서 다시 열어 수정해 주세요.`
            : '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.',
      )
      setSaving(false)
      return
    }
    router.push(`/?date=${date}`)
    router.refresh()
  }

  const shownWeight = weight ?? baseWeight

  return (
    <>
      <div className="grid gap-1.5" role="group" aria-labelledby="weight-label">
        <span id="weight-label" className="text-sm font-medium">
          체중
        </span>
        {shownWeight === null ? (
          <>
            <Input
              aria-label="체중(kg)"
              inputMode="decimal"
              placeholder="예: 72.4"
              className="text-lg"
              value={weightText}
              onChange={(e) => setWeightText(e.target.value)}
              aria-invalid={typedInvalid}
            />
            <span className={cn('text-xs', typedInvalid ? 'text-destructive' : 'text-muted-foreground')}>
              {typedInvalid
                ? '20–300 사이의 숫자로 넣어 주세요.'
                : '처음 한 번만 숫자로 넣어 주세요. 다음부터는 지난 체중에서 버튼으로 맞춰요.'}
            </span>
          </>
        ) : (
          <>
            <Stepper
              label="체중"
              unit="kg"
              value={shownWeight.toFixed(1)}
              onMinus={() => step(-0.1)}
              onPlus={() => step(0.1)}
              minusDisabled={shownWeight <= 20}
            />
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              {weight === null
                ? `지난 기록 ${baseWeight!.toFixed(1)}kg에서 시작해요. 버튼을 누르면 이날 체중으로 저장돼요.`
                : '이날 체중으로 저장돼요.'}
              {weight !== null && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setWeight(null)
                    setWeightText('')
                  }}
                >
                  체중 비우기
                </Button>
              )}
            </span>
          </>
        )}
      </div>

      <div className="grid gap-1.5" role="group" aria-labelledby="water-label">
        <span id="water-label" className="text-sm font-medium">
          물
        </span>
        <Stepper
          label="물"
          unit={`컵 · ${water * ML_PER_CUP}ml`}
          value={String(water)}
          onMinus={() => setWater((w) => Math.max(0, w - 1))}
          onPlus={() => setWater((w) => Math.min(40, w + 1))}
          minusDisabled={water === 0}
          plusDisabled={water >= 40}
        />
      </div>

      <ChipGroup
        id="gi-label"
        title="위장관 증상"
        options={GI_SYMPTOMS.map((s) => ({ value: s, label: GI_LABEL[s] }))}
        selected={gi}
        onToggle={(s) => setGi((list) => toggle(list, s))}
      />
      <ChipGroup
        id="reaction-label"
        title="주사 부위 반응"
        options={SITE_REACTIONS.map((s) => ({ value: s, label: SITE_REACTION_LABEL[s] }))}
        selected={reactions}
        onToggle={(s) => setReactions((list) => toggle(list, s))}
      />

      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}

      <div className="sticky bottom-0 border-t bg-background pt-3 pb-4">
        <Button
          size="lg"
          className="w-full"
          variant={removing ? 'destructive' : 'default'}
          disabled={saving || typedInvalid || (empty && !existing)}
          onClick={save}
        >
          {saving
            ? '저장하는 중…'
            : removing
              ? '이날 몸 상태 기록 지우기'
              : empty
                ? '고른 항목이 없어요'
                : `${formatKoreanDate(date)} 몸 상태 ${existing ? '수정 저장' : '저장하기'}`}
        </Button>
      </div>
    </>
  )
}

function Stepper({
  label,
  unit,
  value,
  onMinus,
  onPlus,
  minusDisabled,
  plusDisabled,
}: {
  label: string
  unit: string
  value: string
  onMinus: () => void
  onPlus: () => void
  minusDisabled?: boolean
  plusDisabled?: boolean
}) {
  return (
    <div className="grid grid-cols-[52px_1fr_52px] items-center border">
      <Button
        type="button"
        variant="secondary"
        className="h-12 rounded-none"
        aria-label={`${label} 줄이기`}
        onClick={onMinus}
        disabled={minusDisabled}
      >
        <MinusIcon />
      </Button>
      <output className="text-center text-xl font-semibold" aria-live="polite">
        {value}
        <small className="ml-1 text-[13px] font-medium text-muted-foreground">{unit}</small>
      </output>
      <Button
        type="button"
        variant="secondary"
        className="h-12 rounded-none"
        aria-label={`${label} 늘리기`}
        onClick={onPlus}
        disabled={plusDisabled}
      >
        <PlusIcon />
      </Button>
    </div>
  )
}

function ChipGroup<T extends string>({
  id,
  title,
  options,
  selected,
  onToggle,
}: {
  id: string
  title: string
  options: { value: T; label: string }[]
  selected: T[]
  onToggle: (value: T) => void
}) {
  return (
    <div className="grid gap-1.5" role="group" aria-labelledby={id}>
      <span id={id} className="text-sm font-medium">
        {title}
      </span>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = selected.includes(o.value)
          return (
            <Button
              key={o.value}
              type="button"
              variant={on ? 'default' : 'outline'}
              className="rounded-full"
              aria-pressed={on}
              onClick={() => onToggle(o.value)}
            >
              {o.label}
            </Button>
          )
        })}
      </div>
    </div>
  )
}
