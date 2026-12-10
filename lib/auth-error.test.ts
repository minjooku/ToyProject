import { expect, test } from 'vitest'

import { authErrorMessage } from '@/lib/auth-error'

test('로그인 실패 메시지를 한국어로 바꾼다', () => {
  expect(authErrorMessage(new Error('Invalid login credentials'))).toBe('이메일 또는 비밀번호가 맞지 않아요.')
})

test('비밀번호 길이 안내에 숫자를 넣어 준다', () => {
  expect(authErrorMessage(new Error('Password should be at least 6 characters.'))).toBe(
    '비밀번호는 6자 이상이어야 해요.',
  )
})

test('모르는 오류는 일반 안내로 보여 준다', () => {
  expect(authErrorMessage(new Error('boom'))).toBe('문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.')
  expect(authErrorMessage('not an error')).toBe('문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.')
})
