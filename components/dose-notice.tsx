import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { LABEL_SOURCE, SITE_LABEL, formatDose, formatKoreanDate } from '@/lib/dose-records'
import type { Notice } from '@/lib/dose-schedule'

function formatRemaining(ms: number): string {
  const minutes = Math.floor(ms / 60_000)
  return `${Math.floor(minutes / 60)}시간 ${minutes % 60}분`
}

const ACCENT = {
  info: 'border-l-4 border-l-primary',
  warn: 'border-l-4 border-l-amber-500',
  danger: 'border-l-4 border-l-destructive',
}

function Source() {
  return <p className="mt-1 text-xs text-muted-foreground">{LABEL_SOURCE}</p>
}

export function DoseNotice({ notice }: { notice: Notice | null }) {
  if (!notice) return null

  switch (notice.kind) {
    case 'first':
      return (
        <Alert role="status" className={ACCENT.info}>
          <AlertTitle>첫 투여를 기록해 보세요</AlertTitle>
          <AlertDescription>
            지난 투여도 날짜를 골라 넣을 수 있어요. 지난 몇 주치를 넣어 두면 다음 투여일과 부위 후보가 바로
            맞춰져요.
          </AlertDescription>
        </Alert>
      )
    case 'today':
      return (
        <Alert role="status" className={ACCENT.info}>
          <AlertTitle>오늘은 투여일이에요</AlertTitle>
          <AlertDescription>
            다음 부위 후보는 <b>{SITE_LABEL[notice.candidateSite]}</b>이에요. 맞은 뒤 기록해 주세요.
          </AlertDescription>
        </Alert>
      )
    case 'overdue':
      return (
        <Alert role="status" className={ACCENT.warn}>
          <AlertTitle>
            예정일 {formatKoreanDate(notice.scheduledDate)}에서 {notice.daysLate}일 지났어요
          </AlertTitle>
          <AlertDescription>
            제품설명서에서는 놓친 투여를 예정일로부터 4일(96시간) 안에 맞도록 안내해요. 남은 시간은{' '}
            <b>{formatRemaining(notice.remainingMs)}</b>이에요.
            <Source />
          </AlertDescription>
        </Alert>
      )
    case 'skip':
      return (
        <Alert role="status" className={ACCENT.danger} variant="destructive">
          <AlertTitle>이번 회차의 투여 기한이 지났어요</AlertTitle>
          <AlertDescription>
            제품설명서에서는 4일(96시간)이 지나면 놓친 회차는 건너뛰고, 다음 정기 투여일에 맞도록 안내해요. 다음
            정기 투여일은 <b>{formatKoreanDate(notice.nextRegularDate)}</b>이에요.
            <Source />
          </AlertDescription>
        </Alert>
      )
    case 'escalation':
      return (
        <Alert role="status" className={ACCENT.info}>
          <AlertTitle>
            이번 주는 용량을 올린 첫 주예요 ({formatDose(notice.fromMg)} → {formatDose(notice.toMg)})
          </AlertTitle>
          <AlertDescription>
            제품설명서에 따르면 메스꺼움, 설사, 구토 같은 위장관 부작용은 용량을 올리는 시기에 더 흔하게
            나타났어요.
            <Source />
          </AlertDescription>
        </Alert>
      )
  }
}
