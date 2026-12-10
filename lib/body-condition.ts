// Daily body condition records (docs/specs/body-condition-log/spec.md).
// "메스꺼움" is the plain-language name for the label's "구역", chosen by the user.

import type { SupabaseClient } from '@supabase/supabase-js'

import { type DoseRecord, addDays } from '@/lib/dose-schedule'

export const GI_SYMPTOMS = [
  'nausea',
  'vomiting',
  'diarrhea',
  'constipation',
  'decreased_appetite',
  'abdominal_pain',
] as const
export type GiSymptom = (typeof GI_SYMPTOMS)[number]

export const SITE_REACTIONS = ['itching', 'swelling', 'redness', 'bruising', 'pain'] as const
export type SiteReaction = (typeof SITE_REACTIONS)[number]

export const GI_LABEL: Record<GiSymptom, string> = {
  nausea: '메스꺼움',
  vomiting: '구토',
  diarrhea: '설사',
  constipation: '변비',
  decreased_appetite: '식욕 감소',
  abdominal_pain: '복통',
}

export const SITE_REACTION_LABEL: Record<SiteReaction, string> = {
  itching: '가려움',
  swelling: '붓기',
  redness: '붉어짐',
  bruising: '멍',
  pain: '통증',
}

export const ML_PER_CUP = 250

export type BodyCondition = {
  id: string
  date: string
  weightKg: number | null
  waterCups: number | null
  giSymptoms: GiSymptom[]
  siteReactions: SiteReaction[]
}

export type BlobSize = 'large' | 'medium' | 'small'

/** Weight of the earliest record that has one: the baseline for the calendar character. */
export function firstWeight(records: BodyCondition[]): number | null {
  const withWeight = records.filter((r) => r.weightKg !== null).sort((a, b) => a.date.localeCompare(b.date))
  return withWeight[0]?.weightKg ?? null
}

/** Under 2% below the baseline (or above it) is large, 2–5% medium, 5% or more small. */
export function blobSize(baseKg: number, weightKg: number): BlobSize {
  const drop = (baseKg - weightKg) / baseKg
  return drop >= 0.05 ? 'small' : drop >= 0.02 ? 'medium' : 'large'
}

/** The closest weight recorded before `date`, where the weight stepper starts. */
export function previousWeight(records: BodyCondition[], date: string): number | null {
  const before = records
    .filter((r) => r.weightKg !== null && r.date < date)
    .sort((a, b) => b.date.localeCompare(a.date))
  return before[0]?.weightKg ?? null
}

export function conditionSummary(r: BodyCondition): string[] {
  const parts: string[] = []
  if (r.weightKg !== null) parts.push(`체중 ${r.weightKg.toFixed(1)}kg`)
  if (r.waterCups) parts.push(`물 ${r.waterCups}컵`)
  if (r.giSymptoms.length) parts.push(r.giSymptoms.map((s) => GI_LABEL[s]).join(', '))
  if (r.siteReactions.length) parts.push(`부위 반응: ${r.siteReactions.map((s) => SITE_REACTION_LABEL[s]).join(', ')}`)
  if (!r.giSymptoms.length && !r.siteReactions.length) parts.push('증상 없음')
  return parts
}

export type EscalationRecap = {
  fromMg: number
  toMg: number
  loggedDays: number
  counts: { label: string; days: number }[]
}

/**
 * When the latest dose is an increase, counts symptom days in the 7 days from the previous
 * increase. Null on a first increase or when that week has no body condition record.
 */
export function escalationRecap(doses: DoseRecord[], conditions: BodyCondition[]): EscalationRecap | null {
  const sorted = [...doses].sort((a, b) => a.doseDate.localeCompare(b.doseDate))
  const n = sorted.length
  if (n < 2 || sorted[n - 1].doseMg <= sorted[n - 2].doseMg) return null

  let i = n - 2
  while (i >= 1 && sorted[i].doseMg <= sorted[i - 1].doseMg) i--
  if (i < 1) return null

  const start = sorted[i].doseDate
  const end = addDays(start, 6)
  const week = conditions.filter((c) => c.date >= start && c.date <= end)
  if (week.length === 0) return null

  const labels = [
    ...GI_SYMPTOMS.map((s) => ({ key: s as string, label: GI_LABEL[s], has: (c: BodyCondition) => c.giSymptoms.includes(s) })),
    ...SITE_REACTIONS.map((s) => ({
      key: s as string,
      label: SITE_REACTION_LABEL[s],
      has: (c: BodyCondition) => c.siteReactions.includes(s),
    })),
  ]
  const counts = labels
    .map(({ label, has }) => ({ label, days: week.filter(has).length }))
    .filter((c) => c.days > 0)
    .sort((a, b) => b.days - a.days)

  return { fromMg: sorted[i - 1].doseMg, toMg: sorted[i].doseMg, loggedDays: week.length, counts }
}

type ConditionRow = {
  id: string
  record_date: string
  weight_kg: number | string | null
  water_cups: number | null
  gi_symptoms: string[]
  site_reactions: string[]
}

function toCondition(row: ConditionRow): BodyCondition {
  return {
    id: row.id,
    date: row.record_date,
    weightKg: row.weight_kg === null ? null : Number(row.weight_kg),
    waterCups: row.water_cups,
    giSymptoms: GI_SYMPTOMS.filter((s) => row.gi_symptoms.includes(s)),
    siteReactions: SITE_REACTIONS.filter((s) => row.site_reactions.includes(s)),
  }
}

/** The signed-in user's records; row-level security limits rows to the owner. */
export async function fetchBodyConditions(supabase: SupabaseClient): Promise<BodyCondition[]> {
  const { data, error } = await supabase
    .from('body_condition_records')
    .select('id, record_date, weight_kg, water_cups, gi_symptoms, site_reactions')
    .order('record_date', { ascending: true })
  if (error) throw error
  return (data as ConditionRow[]).map(toCondition)
}
