'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { Alert, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authErrorMessage } from '@/lib/auth-error'
import { createClient } from '@/lib/supabase/client'

const MIN_PASSWORD_LENGTH = 8

export function SignUpForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`비밀번호는 ${MIN_PASSWORD_LENGTH}자 이상이어야 해요.`)
      return
    }

    setIsLoading(true)
    try {
      const { data, error } = await createClient().auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/confirm` },
      })
      if (error) throw error
      // Projects without email confirmation return a session right away.
      if (data.session) {
        router.push('/')
        router.refresh()
      } else {
        router.push('/auth/sign-up-success')
      }
    } catch (error: unknown) {
      setError(authErrorMessage(error))
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSignUp} className="flex flex-col gap-4">
      {error && (
        <Alert variant="destructive" className="border-l-4 border-l-destructive">
          <AlertTitle>{error}</AlertTitle>
        </Alert>
      )}
      <div className="grid gap-1.5">
        <Label htmlFor="email">이메일</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="password">비밀번호</Label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          aria-describedby="password-help"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <span id="password-help" className="text-xs text-muted-foreground">
          {MIN_PASSWORD_LENGTH}자 이상 입력해 주세요.
        </span>
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
        {isLoading ? '계정을 만드는 중…' : '가입하고 시작하기'}
      </Button>
    </form>
  )
}
