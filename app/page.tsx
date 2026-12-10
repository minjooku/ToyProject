import { redirect } from 'next/navigation'

import { HomeScreen } from '@/components/home-screen'
import { fetchBodyConditions } from '@/lib/body-condition'
import { dateParam } from '@/lib/date-param'
import { fetchDoseRecords } from '@/lib/dose-records'
import { createClient } from '@/lib/supabase/server'

export default async function Page({ searchParams }: PageProps<'/'>) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) redirect('/auth/login')

  const [records, conditions] = await Promise.all([fetchDoseRecords(supabase), fetchBodyConditions(supabase)])
  const { date } = await searchParams

  return (
    <HomeScreen
      email={typeof data.claims.email === 'string' ? data.claims.email : ''}
      records={records}
      conditions={conditions}
      focusDate={dateParam(date)}
    />
  )
}
