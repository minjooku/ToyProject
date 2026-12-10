import type { SupabaseClient } from '@supabase/supabase-js'

import { type DoseRecord, type Site, SITES, parseDate } from '@/lib/dose-schedule'

export const SITE_LABEL: Record<Site, string> = {
  arm_left: '위팔 왼쪽',
  arm_right: '위팔 오른쪽',
  abdomen_left: '복부 왼쪽',
  abdomen_right: '복부 오른쪽',
  thigh_left: '허벅지 왼쪽',
  thigh_right: '허벅지 오른쪽',
}

/** Display order: the user's left side in the left column, right side in the right column. */
export const SITE_DISPLAY_ORDER: Site[] = [
  'arm_left',
  'arm_right',
  'abdomen_left',
  'abdomen_right',
  'thigh_left',
  'thigh_right',
]

export const LABEL_SOURCE = '출처: 마운자로 제품설명서'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

/** '2026-12-08' → '12월 8일(화)' */
export function formatKoreanDate(date: string): string {
  const d = parseDate(date)
  return `${d.getMonth() + 1}월 ${d.getDate()}일(${WEEKDAYS[d.getDay()]})`
}

export function formatDose(mg: number): string {
  return `${mg}mg`
}

type DoseRow = { id: string; dose_date: string; dose_mg: number | string; site: string }

function toRecord(row: DoseRow): DoseRecord | null {
  if (!(SITES as readonly string[]).includes(row.site)) return null
  return { id: row.id, doseDate: row.dose_date, doseMg: Number(row.dose_mg), site: row.site as Site }
}

/** The signed-in user's records; row-level security limits rows to the owner. */
export async function fetchDoseRecords(supabase: SupabaseClient): Promise<DoseRecord[]> {
  const { data, error } = await supabase
    .from('dose_records')
    .select('id, dose_date, dose_mg, site')
    .order('dose_date', { ascending: true })
  if (error) throw error
  return (data as DoseRow[]).map(toRecord).filter((r): r is DoseRecord => r !== null)
}
