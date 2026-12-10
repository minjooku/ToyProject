import { expect, test } from 'vitest'

import { dateParam } from '@/lib/date-param'

test('실제 있는 날짜만 받아들인다', () => {
  expect(dateParam('2026-12-01')).toBe('2026-12-01')
  expect(dateParam('2026-13-45')).toBeNull()
  expect(dateParam('2026-02-31')).toBeNull()
  expect(dateParam('<script>')).toBeNull()
  expect(dateParam(undefined)).toBeNull()
  expect(dateParam(['2026-12-01'])).toBeNull()
})
