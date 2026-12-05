import { useEffect, useMemo, useState } from "react"

const activityKey = "tuantuan.discover.activity.v1"
export const recentLimit = 5

function readActivity(eventIds) {
  let saved
  try {
    saved = JSON.parse(window.localStorage.getItem(activityKey))
  } catch {
    saved = null
  }

  const validIds = (ids) => Array.isArray(ids)
    ? [...new Set(ids.filter((id) => eventIds.has(id)))]
    : []
  const comments = {}
  for (const [id, entries] of Object.entries(saved?.comments ?? {})) {
    if (eventIds.has(id) && Array.isArray(entries)) {
      comments[id] = entries.filter((text) => typeof text === "string" && text.trim() && text.length <= 300)
    }
  }

  return {
    recent: validIds(saved?.recent).slice(0, recentLimit),
    favorites: validIds(saved?.favorites),
    registrations: validIds(saved?.registrations),
    comments,
  }
}

export function useDiscoverActivity(events) {
  const eventIds = useMemo(() => new Set(events.map(({ id }) => id)), [events])
  const [activity, setActivity] = useState(() => readActivity(eventIds))

  useEffect(() => {
    try {
      const serialized = JSON.stringify(activity)
      if (window.localStorage.getItem(activityKey) !== serialized) {
        window.localStorage.setItem(activityKey, serialized)
      }
    } catch {
      // The same UI state remains usable for this session.
    }
  }, [activity])

  useEffect(() => {
    const restore = ({ key }) => {
      if (key === activityKey || key === null) setActivity(readActivity(eventIds))
    }
    window.addEventListener("storage", restore)
    return () => window.removeEventListener("storage", restore)
  }, [eventIds])

  return [activity, setActivity]
}
