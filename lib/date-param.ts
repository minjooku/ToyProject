import { formatDate, parseDate } from '@/lib/dose-schedule'

/** A 'YYYY-MM-DD' search param that names a real calendar date, else null. */
export function dateParam(value: string | string[] | undefined): string | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  return formatDate(parseDate(value)) === value ? value : null
}
