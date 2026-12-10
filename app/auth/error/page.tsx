import Link from 'next/link'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

// The reason stays out of the page: it comes from the URL, and anyone can write a URL.
export default function Page() {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-medium tracking-normal">인증을 마치지 못했어요</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              링크가 만료됐거나 이미 사용됐을 수 있어요. 다시 로그인하거나 가입해 주세요.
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
