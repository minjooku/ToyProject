import { Malang } from '@/components/malang'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { cn } from '@/lib/utils'

const TONE = {
  info: 'bg-primary/10 text-primary',
  warn: 'bg-amber-500/15 text-amber-800 dark:text-amber-200',
  danger: 'bg-destructive/10 text-destructive',
} as const

type Props = {
  tone?: keyof typeof TONE
  title: React.ReactNode
  children?: React.ReactNode
  role?: 'status' | 'alert'
}

/** A tinted Alert where 말랑이 speaks: used for in-app guidance, warnings and errors. */
export function MalangNotice({ tone = 'info', title, children, role = 'status' }: Props) {
  return (
    <Alert role={role} className={cn('rounded-2xl border-0 p-4 has-[>svg]:gap-x-3 *:[svg]:translate-y-0', TONE[tone])}>
      <Malang className="size-11" />
      <AlertTitle className="text-[15px] font-semibold">{title}</AlertTitle>
      {children && <AlertDescription className="text-current/85">{children}</AlertDescription>}
    </Alert>
  )
}

/** Small print under a notice that names the product label as the source. */
export function NoticeSource({ children }: { children: React.ReactNode }) {
  return <p className="mt-1 text-xs opacity-75">{children}</p>
}
