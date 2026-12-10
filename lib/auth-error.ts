// Supabase Auth returns English messages; show the common ones in Korean.
const MESSAGES: Array<[RegExp, string]> = [
  [/invalid login credentials/i, '이메일 또는 비밀번호가 맞지 않아요.'],
  [/email not confirmed/i, '이메일 인증을 아직 마치지 않았어요. 받은 메일의 링크를 눌러 주세요.'],
  [/user already registered/i, '이미 가입한 이메일이에요. 로그인해 주세요.'],
  [/password should be at least (\d+)/i, '비밀번호는 $1자 이상이어야 해요.'],
  [/unable to validate email|invalid format|email address .* is invalid/i, '이메일 형식을 확인해 주세요.'],
  [/rate limit|too many requests|security purposes/i, '요청이 많아요. 잠시 뒤 다시 시도해 주세요.'],
]

export function authErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : ''
  for (const [pattern, korean] of MESSAGES) {
    const match = message.match(pattern)
    if (match) return korean.replace('$1', match[1] ?? '')
  }
  return '문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.'
}
