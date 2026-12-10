'use client'

import { useSyncExternalStore } from 'react'

import { formatDate } from '@/lib/dose-schedule'

// The schedule depends on the user's local calendar date, which the server
// cannot know, so it is read on the client only (null while server rendering).
let snapshot: { today: string; now: Date } | null = null

function subscribe(onChange: () => void) {
  const refresh = () => {
    snapshot = null
    onChange()
  }
  // A screen mounting after client navigation must not reuse an old reading.
  refresh()
  const id = setInterval(refresh, 60_000)
  return () => clearInterval(id)
}

function getSnapshot() {
  if (!snapshot) {
    const now = new Date()
    snapshot = { today: formatDate(now), now }
  }
  return snapshot
}

export function useToday(): { today: string; now: Date } | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null)
}
