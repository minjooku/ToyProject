import { redirect } from 'next/navigation'

import { ConditionForm } from '@/components/condition-form'
import { fetchBodyConditions } from '@/lib/body-condition'
import { dateParam } from '@/lib/date-param'
import { createClient } from '@/lib/supabase/server'

export default async function Page({ searchParams }: PageProps<'/condition'>) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) redirect('/auth/login?next=/condition')

  const conditions = await fetchBodyConditions(supabase)
  const { date } = await searchParams

  return <ConditionForm conditions={conditions} initialDate={dateParam(date)} />
}
