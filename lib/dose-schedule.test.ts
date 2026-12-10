import { describe, expect, test } from 'vitest'

import { type DoseRecord, type Site, findConflict, summarize } from '@/lib/dose-schedule'

const TODAY = '2026-12-10'
const NOW = new Date(2026, 11, 10, 14, 20)

let seq = 0
const rec = (doseDate: string, doseMg: number, site: Site): DoseRecord => ({
  id: `r${++seq}`,
  doseDate,
  doseMg,
  site,
})

describe('summarize', () => {
  test('기록이 없으면 첫 사용 안내를 보여 준다', () => {
    const s = summarize([], TODAY, NOW)
    expect(s.notice).toEqual({ kind: 'first' })
    expect(s.nextDate).toBeNull()
    expect(s.roundDone).toBe(false)
  })

  test('오늘 기록하면 다음 투여일은 7일 뒤이고 이번 회차는 완료다', () => {
    const s = summarize([rec('2026-12-10', 5, 'abdomen_right')], TODAY, NOW)
    expect(s.nextDate).toBe('2026-12-17')
    expect(s.roundDone).toBe(true)
    expect(s.notice).toBeNull()
  })

  test('6곳 중 5곳을 맞았으면 남은 1곳이 다음 부위 후보다', () => {
    const records = [
      rec('2026-11-05', 5, 'abdomen_right'),
      rec('2026-11-12', 5, 'thigh_right'),
      rec('2026-11-19', 5, 'arm_right'),
      rec('2026-11-26', 5, 'arm_left'),
      rec('2026-12-03', 5, 'abdomen_left'),
    ]
    expect(summarize(records, TODAY, NOW).candidateSite).toBe('thigh_left')
  })

  test('6곳을 모두 맞았으면 가장 오래전에 맞은 곳이 후보다', () => {
    const records = [
      rec('2026-10-29', 5, 'thigh_left'),
      rec('2026-11-05', 5, 'abdomen_right'),
      rec('2026-11-12', 5, 'thigh_right'),
      rec('2026-11-19', 5, 'arm_right'),
      rec('2026-11-26', 5, 'arm_left'),
      rec('2026-12-03', 5, 'abdomen_left'),
    ]
    expect(summarize(records, TODAY, NOW).candidateSite).toBe('thigh_left')
  })

  test('마지막 투여가 7일 전이면 투여일 안내를 보여 준다', () => {
    const s = summarize([rec('2026-12-03', 5, 'arm_left')], TODAY, NOW)
    expect(s.notice).toEqual({ kind: 'today', candidateSite: 'abdomen_right' })
  })

  test('마지막 투여가 9일 전이면 2일 지났다는 것과 96시간 기한까지 남은 시간을 보여 준다', () => {
    const s = summarize([rec('2026-12-01', 5, 'arm_right')], TODAY, NOW)
    expect(s.notice).toEqual({
      kind: 'overdue',
      scheduledDate: '2026-12-08',
      daysLate: 2,
      remainingMs: (33 * 60 + 40) * 60 * 1000,
    })
  })

  test('마지막 투여가 12일 전이면 건너뛰기 안내와 다음 정기 투여일을 보여 준다', () => {
    const s = summarize([rec('2026-11-28', 5, 'thigh_right')], TODAY, NOW)
    expect(s.notice).toEqual({
      kind: 'skip',
      scheduledDate: '2026-12-05',
      nextRegularDate: '2026-12-12',
    })
  })

  test('직전보다 높은 용량을 3일 전에 기록했으면 증량 주간 안내를 보여 준다', () => {
    const records = [rec('2026-11-30', 5, 'arm_left'), rec('2026-12-07', 7.5, 'thigh_left')]
    expect(summarize(records, TODAY, NOW).notice).toEqual({
      kind: 'escalation',
      fromMg: 5,
      toMg: 7.5,
    })
  })

  test('증량 주간이어도 투여일이면 투여일 안내가 우선한다', () => {
    const records = [rec('2026-11-26', 5, 'arm_left'), rec('2026-12-03', 7.5, 'thigh_left')]
    expect(summarize(records, TODAY, NOW).notice?.kind).toBe('today')
  })

  test('기록 순서와 상관없이 날짜가 가장 늦은 기록을 마지막 투여로 본다', () => {
    const records = [rec('2026-12-08', 5, 'thigh_left'), rec('2026-11-10', 5, 'abdomen_right')]
    const s = summarize(records, TODAY, NOW)
    expect(s.last?.doseDate).toBe('2026-12-08')
    expect(s.lastUsedBySite).toEqual({ thigh_left: '2026-12-08', abdomen_right: '2026-11-10' })
  })
})

describe('findConflict', () => {
  const records = [rec('2026-12-08', 5, 'thigh_left')]

  test('2일 떨어진 날짜는 72시간 미만이라 가까운 기록으로 알려 준다', () => {
    expect(findConflict(records, '2026-12-10')).toEqual({ sameDay: null, near: records[0] })
  })

  test('3일 이상 떨어지면 충돌이 없다', () => {
    expect(findConflict(records, '2026-12-11')).toEqual({ sameDay: null, near: null })
  })

  test('같은 날짜에 기록이 있으면 같은 날 기록으로 알려 준다', () => {
    expect(findConflict(records, '2026-12-08').sameDay).toBe(records[0])
  })

  test('수정 중인 기록 자신은 충돌로 보지 않는다', () => {
    expect(findConflict(records, '2026-12-09', records[0].id)).toEqual({ sameDay: null, near: null })
  })
})
