import Link from 'next/link'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default function Page() {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-medium tracking-normal">가입 신청을 받았어요</CardTitle>
            <CardDescription>이메일을 확인해 주세요.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              보내 드린 메일의 링크를 누르면 가입이 끝나요. 그다음 로그인해 주세요.
            </p>
            <Link href="/auth/login" className="text-sm underline underline-offset-4">
              로그인 화면으로
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
