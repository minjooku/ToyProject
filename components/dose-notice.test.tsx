import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'

import { DoseDoneNotice, DoseNotice } from '@/components/dose-notice'

test('놓친 투여 안내는 지난 일수, 남은 시간, 출처를 함께 보여 준다', () => {
  render(
    <DoseNotice
      notice={{ kind: 'overdue', scheduledDate: '2026-12-08', daysLate: 2, remainingMs: (33 * 60 + 40) * 60_000 }}
    />,
  )
  expect(screen.getByText('앗, 예정일(12월 8일(화))에서 2일 지났어요')).toBeInTheDocument()
  expect(screen.getByText('33시간 40분')).toBeInTheDocument()
  expect(screen.getByText('출처: 마운자로 제품설명서')).toBeInTheDocument()
})

test('기한이 지난 안내는 다음 정기 투여일을 알려 준다', () => {
  render(<DoseNotice notice={{ kind: 'skip', scheduledDate: '2026-12-05', nextRegularDate: '2026-12-12' }} />)
  expect(screen.getByText('이번 회차는 기한이 지났어요')).toBeInTheDocument()
  expect(screen.getByText('12월 12일(토)')).toBeInTheDocument()
})

test('안내할 것이 없으면 아무것도 그리지 않는다', () => {
  const { container } = render(<DoseNotice notice={null} />)
  expect(container).toBeEmptyDOMElement()
})

test('이번 회차를 마치면 다음 투여일을 알려 준다', () => {
  render(<DoseDoneNotice nextDate="2026-12-15" />)
  expect(screen.getByText('이번 회차 투여 완료! 잘하고 있어요')).toBeInTheDocument()
  expect(screen.getByText('12월 15일(화)')).toBeInTheDocument()
})

test('증량 주간 안내는 직전 증량 주의 증상 일수를 덧붙인다', () => {
  render(
    <DoseNotice
      notice={{ kind: 'escalation', fromMg: 5, toMg: 7.5 }}
      recap={{
        fromMg: 2.5,
        toMg: 5,
        loggedDays: 5,
        counts: [
          { label: '메스꺼움', days: 3 },
          { label: '식욕 감소', days: 2 },
          { label: '붓기', days: 1 },
        ],
      }}
    />,
  )
  expect(screen.getByText('이번 주부터 용량이 올랐어요 (5mg → 7.5mg)')).toBeInTheDocument()
  expect(screen.getByText('출처: 마운자로 제품설명서')).toBeInTheDocument()
  expect(
    screen.getByText('2.5mg → 5mg으로 올린 주에는 메스꺼움 3일, 식욕 감소 2일, 붓기 1일을 기록했어요.'),
  ).toBeInTheDocument()
})

test('직전 증량 주에 증상이 없었으면 기록 일수만 알려 준다', () => {
  render(
    <DoseNotice
      notice={{ kind: 'escalation', fromMg: 5, toMg: 7.5 }}
      recap={{ fromMg: 2.5, toMg: 5, loggedDays: 2, counts: [] }}
    />,
  )
  expect(
    screen.getByText('2.5mg → 5mg으로 올린 주에는 몸 상태를 2일 기록했고, 증상이나 부위 반응은 없었어요.'),
  ).toBeInTheDocument()
})

test('회고할 기록이 없으면 지난 증량 문장을 붙이지 않는다', () => {
  render(<DoseNotice notice={{ kind: 'escalation', fromMg: 2.5, toMg: 5 }} recap={null} />)
  expect(screen.queryByText(/올린 주에는/)).not.toBeInTheDocument()
})
