import { redirect } from 'next/navigation'

import { RecordForm } from '@/components/record-form'
import { dateParam } from '@/lib/date-param'
import { fetchDoseRecords } from '@/lib/dose-records'
import { createClient } from '@/lib/supabase/server'

export default async function Page({ searchParams }: PageProps<'/record'>) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) redirect('/auth/login?next=/record')

  const records = await fetchDoseRecords(supabase)
  const { id, date } = await searchParams

  const editing = typeof id === 'string' ? (records.find((r) => r.id === id) ?? null) : null
  if (typeof id === 'string' && !editing) redirect('/')

  return (
    <RecordForm
      records={records}
      editing={editing}
      initialDate={dateParam(date)}
    />
  )
}
