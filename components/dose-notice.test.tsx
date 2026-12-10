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
