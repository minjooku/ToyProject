import Link from 'next/link'

import { Malang } from '@/components/malang'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const TABS = [
  { mode: 'login', href: '/auth/login', label: '로그인' },
  { mode: 'sign-up', href: '/auth/sign-up', label: '가입' },
] as const

/** Shared frame for the login and sign-up pages: app intro plus a login/sign-up tab switch. */
export function AuthShell({ mode, children }: { mode: 'login' | 'sign-up'; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-4 pt-10 pb-10">
      <div className="flex flex-col gap-1">
        <Malang className="mb-1.5 size-14" label="말랑이" />
        <h1 className="text-xl font-semibold">투여 기록</h1>
        <p className="text-sm text-muted-foreground">
          안녕하세요, 말랑이에요! 주 1회 마운자로 투여, 다음 투여일과 부위까지 제가 같이 챙겨 드릴게요.
        </p>
      </div>
      <Card>
        <CardContent className="flex flex-col gap-4">
          <nav aria-label="로그인 또는 가입" className="grid grid-cols-2 rounded-full bg-muted p-[3px]">
            {TABS.map((tab) => (
              <Link
                key={tab.mode}
                href={tab.href}
                aria-current={tab.mode === mode ? 'page' : undefined}
                className={cn(
                  'rounded-full py-1.5 text-center text-sm text-muted-foreground',
                  tab.mode === mode && 'bg-background font-semibold text-foreground',
                )}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
          {children}
        </CardContent>
      </Card>
    </main>
  )
}
