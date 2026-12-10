// Scheduling rules for weekly Mounjaro doses (docs/specs/weekly-dose-log/spec.md).
// Dates are local calendar dates in 'YYYY-MM-DD' form; dose times are not recorded.

export const DOSES_MG = [2.5, 5, 7.5, 10, 12.5, 15] as const

/** Order used to pick a never-used site as the next candidate. */
export const SITES = [
  'abdomen_right',
  'thigh_right',
  'arm_right',
  'arm_left',
  'thigh_left',
  'abdomen_left',
] as const

export type Site = (typeof SITES)[number]

export type DoseRecord = {
  id: string
  doseDate: string
  doseMg: number
  site: Site
}

export type Notice =
  | { kind: 'first' }
  | { kind: 'today'; candidateSite: Site }
  | { kind: 'overdue'; scheduledDate: string; daysLate: number; remainingMs: number }
  | { kind: 'skip'; scheduledDate: string; nextRegularDate: string }
  | { kind: 'escalation'; fromMg: number; toMg: number }

export type DoseSummary = {
  last: DoseRecord | null
  nextDate: string | null
  roundDone: boolean
  candidateSite: Site
  lastUsedBySite: Partial<Record<Site, string>>
  notice: Notice | null
}

const DAY_MS = 24 * 60 * 60 * 1000
const MISSED_DOSE_WINDOW_MS = 96 * 60 * 60 * 1000
const MIN_GAP_DAYS = 3

export function parseDate(date: string): Date {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function formatDate(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

export function addDays(date: string, days: number): string {
  const d = parseDate(date)
  d.setDate(d.getDate() + days)
  return formatDate(d)
}

/** Whole calendar days from `from` to `to` (positive when `to` is later). */
export function daysBetween(from: string, to: string): number {
  return Math.round((parseDate(to).getTime() - parseDate(from).getTime()) / DAY_MS)
}

export function summarize(records: DoseRecord[], today: string, now: Date): DoseSummary {
  const sorted = [...records].sort((a, b) => a.doseDate.localeCompare(b.doseDate))
  const last = sorted.at(-1) ?? null
  const prev = sorted.at(-2) ?? null

  const lastUsedBySite: Partial<Record<Site, string>> = {}
  for (const r of sorted) lastUsedBySite[r.site] = r.doseDate

  const unused = SITES.find((s) => !lastUsedBySite[s])
  const candidateSite =
    unused ??
    SITES.reduce((oldest, s) => (lastUsedBySite[s]! < lastUsedBySite[oldest]! ? s : oldest))

  if (!last) {
    return { last, nextDate: null, roundDone: false, candidateSite, lastUsedBySite, notice: { kind: 'first' } }
  }

  const nextDate = addDays(last.doseDate, 7)
  const sinceLast = daysBetween(last.doseDate, today)
  const roundDone = sinceLast >= 0 && sinceLast <= 6

  let notice: Notice | null = null
  if (today > nextDate) {
    const deadline = parseDate(nextDate).getTime() + MISSED_DOSE_WINDOW_MS
    if (now.getTime() < deadline) {
      notice = {
        kind: 'overdue',
        scheduledDate: nextDate,
        daysLate: daysBetween(nextDate, today),
        remainingMs: deadline - now.getTime(),
      }
    } else {
      let nextRegularDate = nextDate
      while (nextRegularDate < today) nextRegularDate = addDays(nextRegularDate, 7)
      notice = { kind: 'skip', scheduledDate: nextDate, nextRegularDate }
    }
  } else if (today === nextDate) {
    notice = { kind: 'today', candidateSite }
  } else if (prev && last.doseMg > prev.doseMg && roundDone) {
    notice = { kind: 'escalation', fromMg: prev.doseMg, toMg: last.doseMg }
  }

  return { last, nextDate, roundDone, candidateSite, lastUsedBySite, notice }
}

/**
 * Records that clash with a dose on `date`: one on the same date (blocks saving),
 * or one less than 72 hours (3 days) away (warns). `excludeId` is the record being edited.
 */
export function findConflict(
  records: DoseRecord[],
  date: string,
  excludeId?: string,
): { sameDay: DoseRecord | null; near: DoseRecord | null } {
  const others = records.filter((r) => r.id !== excludeId)
  const sameDay = others.find((r) => r.doseDate === date) ?? null
  const near =
    others.find((r) => r.doseDate !== date && Math.abs(daysBetween(r.doseDate, date)) < MIN_GAP_DAYS) ?? null
  return { sameDay, near }
}

/** Fill colour for a site by days since it was last used: warm red (0) to green (28+ or never). */
export function recencyColor(daysAgo: number | null): string {
  const t = daysAgo === null ? 1 : Math.min(Math.max(daysAgo, 0) / 28, 1)
  return `oklch(${(0.68 + t * 0.2).toFixed(3)} ${(0.17 - t * 0.04).toFixed(3)} ${(25 + t * 120).toFixed(1)})`
}
