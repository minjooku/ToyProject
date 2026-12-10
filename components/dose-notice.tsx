import { MalangNotice, NoticeSource } from '@/components/malang-notice'
import { LABEL_SOURCE, SITE_LABEL, formatDose, formatKoreanDate } from '@/lib/dose-records'
import type { EscalationRecap } from '@/lib/body-condition'
import type { Notice } from '@/lib/dose-schedule'

function formatRemaining(ms: number): string {
  const minutes = Math.floor(ms / 60_000)
  return `${Math.floor(minutes / 60)}시간 ${minutes % 60}분`
}

function RecapLine({ recap }: { recap: EscalationRecap }) {
  const change = `${formatDose(recap.fromMg)} → ${formatDose(recap.toMg)}으로 올린 주에는`
  const text = recap.counts.length
    ? `${change} ${recap.counts.map((c) => `${c.label} ${c.days}일`).join(', ')}을 기록했어요.`
    : `${change} 몸 상태를 ${recap.loggedDays}일 기록했고, 증상이나 부위 반응은 없었어요.`
  return <p className="mt-2 bg-muted px-2.5 py-2 text-foreground">{text}</p>
}

export function DoseNotice({ notice, recap = null }: { notice: Notice | null; recap?: EscalationRecap | null }) {
  if (!notice) return null

  switch (notice.kind) {
    case 'first':
      return (
        <MalangNotice title="반가워요, 저는 말랑이에요!">
          첫 투여를 같이 기록해 볼까요? 지난 투여도 날짜만 고르면 넣을 수 있어요. 몇 주치를 넣어 두면 다음
          투여일과 부위 후보를 제가 바로 챙겨 드릴게요.
        </MalangNotice>
      )
    case 'today':
      return (
        <MalangNotice title="오늘은 투여일이에요!">
          이번엔 <b>{SITE_LABEL[notice.candidateSite]}</b> 차례예요. 맞고 나서 저한테 알려 주세요.
        </MalangNotice>
      )
    case 'overdue':
      return (
        <MalangNotice
          tone="warn"
          title={`앗, 예정일(${formatKoreanDate(notice.scheduledDate)})에서 ${notice.daysLate}일 지났어요`}
        >
          제품설명서에서는 놓친 투여를 예정일로부터 4일(96시간) 안에 맞도록 안내하고 있어요. 남은 시간은{' '}
          <b>{formatRemaining(notice.remainingMs)}</b>이에요.
          <NoticeSource>{LABEL_SOURCE}</NoticeSource>
        </MalangNotice>
      )
    case 'skip':
      return (
        <MalangNotice tone="danger" title="이번 회차는 기한이 지났어요">
          제품설명서에서는 4일(96시간)이 지나면 놓친 회차는 건너뛰고, 다음 정기 투여일에 맞도록 안내해요. 다음
          정기 투여일은 <b>{formatKoreanDate(notice.nextRegularDate)}</b>이에요. 그날 들어오시면 제가 다시 알려
          드릴게요.
          <NoticeSource>{LABEL_SOURCE}</NoticeSource>
        </MalangNotice>
      )
    case 'escalation':
      return (
        <MalangNotice title={`이번 주부터 용량이 올랐어요 (${formatDose(notice.fromMg)} → ${formatDose(notice.toMg)})`}>
          제품설명서에 따르면 메스꺼움, 설사, 구토 같은 위장관 부작용은 용량을 올리는 시기에 더 흔하게
          나타났어요.
          <NoticeSource>{LABEL_SOURCE}</NoticeSource>
          {recap && <RecapLine recap={recap} />}
        </MalangNotice>
      )
  }
}

/** Shown when this round's dose is already logged and no other notice applies. */
export function DoseDoneNotice({ nextDate }: { nextDate: string }) {
  return (
    <MalangNotice title="이번 회차 투여 완료! 잘하고 있어요">
      다음 투여일은 <b>{formatKoreanDate(nextDate)}</b>이에요. 그날 들어오시면 제가 먼저 알려 드릴게요.
    </MalangNotice>
  )
}
