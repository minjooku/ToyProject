import { describe, expect, test } from 'vitest'

import {
  type BodyCondition,
  blobSize,
  conditionSummary,
  escalationRecap,
  firstWeight,
  previousWeight,
} from '@/lib/body-condition'
import type { DoseRecord } from '@/lib/dose-schedule'

let seq = 0
const cond = (date: string, fields: Partial<Omit<BodyCondition, 'id' | 'date'>> = {}): BodyCondition => ({
  id: `c${++seq}`,
  date,
  weightKg: null,
  waterCups: null,
  giSymptoms: [],
  siteReactions: [],
  ...fields,
})
const dose = (doseDate: string, doseMg: number): DoseRecord => ({
  id: `d${++seq}`,
  doseDate,
  doseMg,
  site: 'abdomen_right',
})

describe('blobSize', () => {
  const records = [
    cond('2026-11-02', { weightKg: 76.2 }),
    cond('2026-11-25', { weightKg: 75.0 }),
    cond('2026-12-01', { weightKg: 74.4 }),
    cond('2026-12-08', { weightKg: 72.3 }),
  ]

  test('첫 체중 76.2kg 기준으로 75.0은 큰, 74.4는 중간, 72.3은 작은 캐릭터다', () => {
    const base = firstWeight(records)
    expect(base).toBe(76.2)
    expect(blobSize(base!, 75.0)).toBe('large')
    expect(blobSize(base!, 74.4)).toBe('medium')
    expect(blobSize(base!, 72.3)).toBe('small')
  })

  test('체중이 늘어난 날은 큰 캐릭터다', () => {
    expect(blobSize(76.2, 78)).toBe('large')
  })

  test('첫 체중 기록을 지우면 다음으로 이른 체중이 기준이 된다', () => {
    const rest = records.slice(1)
    expect(firstWeight(rest)).toBe(75.0)
    expect(blobSize(75.0, 74.4)).toBe('large')
    expect(blobSize(75.0, 72.3)).toBe('medium')
  })

  test('체중 없는 기록은 기준에서 빠진다', () => {
    expect(firstWeight([cond('2026-10-01', { waterCups: 3 }), ...records])).toBe(76.2)
    expect(firstWeight([cond('2026-10-01', { waterCups: 3 })])).toBeNull()
  })
})

describe('previousWeight', () => {
  test('그 날짜보다 앞선 가장 가까운 체중을 돌려준다', () => {
    const records = [cond('2026-12-01', { weightKg: 74.4 }), cond('2026-12-05', { weightKg: 73.1 })]
    expect(previousWeight(records, '2026-12-08')).toBe(73.1)
    expect(previousWeight(records, '2026-12-03')).toBe(74.4)
    expect(previousWeight(records, '2026-12-01')).toBeNull()
  })
})

describe('conditionSummary', () => {
  test('기록된 항목만 보여 주고 증상이 없으면 증상 없음을 붙인다', () => {
    expect(conditionSummary(cond('2026-12-01', { waterCups: 3, giSymptoms: ['nausea'] }))).toEqual(['물 3컵', '메스꺼움'])
    expect(
      conditionSummary(cond('2026-12-08', { weightKg: 72.3, waterCups: 5, siteReactions: ['itching'] })),
    ).toEqual(['체중 72.3kg', '물 5컵', '부위 반응: 가려움'])
    expect(conditionSummary(cond('2026-12-09', { weightKg: 72 }))).toEqual(['체중 72.0kg', '증상 없음'])
  })
})

describe('escalationRecap', () => {
  const doses = [
    dose('2026-11-09', 2.5),
    dose('2026-11-16', 5),
    dose('2026-11-23', 5),
    dose('2026-11-30', 5),
    dose('2026-12-07', 7.5),
  ]

  test('직전 증량 주 7일의 증상과 부위 반응 일수를 많은 순서로 센다', () => {
    const conditions = [
      cond('2026-11-16', { siteReactions: ['swelling'] }),
      cond('2026-11-17', { giSymptoms: ['nausea'] }),
      cond('2026-11-18', { giSymptoms: ['nausea', 'decreased_appetite'] }),
      cond('2026-11-19', { giSymptoms: ['nausea'] }),
      cond('2026-11-20', { giSymptoms: ['decreased_appetite'] }),
      cond('2026-11-23', { giSymptoms: ['vomiting'] }),
    ]
    expect(escalationRecap(doses, conditions)).toEqual({
      fromMg: 2.5,
      toMg: 5,
      loggedDays: 5,
      counts: [
        { label: '메스꺼움', days: 3 },
        { label: '식욕 감소', days: 2 },
        { label: '붓기', days: 1 },
      ],
    })
  })

  test('기록은 있지만 증상이 없으면 빈 목록과 기록 일수를 돌려준다', () => {
    const recap = escalationRecap(doses, [cond('2026-11-17', { weightKg: 74 }), cond('2026-11-22', { waterCups: 4 })])
    expect(recap).toEqual({ fromMg: 2.5, toMg: 5, loggedDays: 2, counts: [] })
  })

  test('직전 증량 주에 기록이 없으면 null이다', () => {
    expect(escalationRecap(doses, [cond('2026-11-25', { giSymptoms: ['nausea'] })])).toBeNull()
  })

  test('처음 증량한 경우 null이다', () => {
    const first = [dose('2026-11-16', 2.5), dose('2026-11-23', 2.5), dose('2026-12-07', 5)]
    expect(escalationRecap(first, [cond('2026-11-17', { giSymptoms: ['nausea'] })])).toBeNull()
  })

  test('마지막 기록이 증량이 아니면 null이다', () => {
    expect(escalationRecap(doses.slice(0, 4), [cond('2026-11-17', { giSymptoms: ['nausea'] })])).toBeNull()
  })
})
