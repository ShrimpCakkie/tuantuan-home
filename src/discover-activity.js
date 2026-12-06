import { useEffect, useMemo, useRef, useState } from "react"
import { readDemoState, writeDemoState } from "./demo-api.js"

const activityKey = "tuantuan.discover.activity.v1"
export const recentLimit = 5

function normalizeActivity(eventIds, saved) {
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

function readActivity(eventIds) {
  try {
    return normalizeActivity(eventIds, JSON.parse(window.localStorage.getItem(activityKey)))
  } catch {
    return normalizeActivity(eventIds, null)
  }
}

export function useDiscoverActivity(events) {
  const eventIds = useMemo(() => new Set(events.map(({ id }) => id)), [events])
  const [activity, setActivity] = useState(() => readActivity(eventIds))
  const current = useRef(activity)
  const changed = useRef(false)

  function replace(next) {
    current.current = next
    setActivity(next)
  }

  useEffect(() => {
    let active = true
    readDemoState().then(({ student }) => {
      if (active && !changed.current && student?.activity) replace(normalizeActivity(eventIds, student.activity))
    }).catch(() => {})
    return () => { active = false }
  }, [eventIds])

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
      if (key === activityKey || key === null) replace(readActivity(eventIds))
    }
    window.addEventListener("storage", restore)
    return () => window.removeEventListener("storage", restore)
  }, [eventIds])

  function update(transform) {
    changed.current = true
    const next = transform(current.current)
    replace(next)
    writeDemoState("student", "activity", next).catch(() => {})
  }
  return [activity, update]
}
