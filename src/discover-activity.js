import { useEffect, useMemo, useRef, useState } from "react"
import { readDemoState, standalone, writeDemoState } from "./demo-api.js"

const activityKey = "tuantuan.discover.activity.v1"
const accountsKey = "tuantuan.discover.accounts.v1"
export const recentLimit = 5

function readStore() {
  let saved
  try {
    saved = JSON.parse(window.localStorage.getItem(activityKey))
  } catch {
    saved = null
  }

  let accounts
  try {
    accounts = JSON.parse(window.localStorage.getItem(accountsKey))
  } catch {
    accounts = null
  }
  if (accounts?.people && accounts?.comments) return accounts
  return {
    people: { student: {
      recent: Array.isArray(saved?.recent) ? saved.recent : [],
      favorites: Array.isArray(saved?.favorites) ? saved.favorites : [],
      registrations: Array.isArray(saved?.registrations) ? saved.registrations : [],
      scheduleInitialized: Boolean(saved?.scheduleInitialized),
    } },
    comments: saved?.comments && typeof saved.comments === "object" ? saved.comments : {},
  }
}

function selectActivity(store, accountId, eventIds, initialRegistrations) {
  const local = store.people[accountId] ?? {}
  const validIds = (ids) => Array.isArray(ids) ? [...new Set(ids.filter((id) => eventIds.has(id)))] : []
  const seed = accountId === "student" && !local.scheduleInitialized ? initialRegistrations : []
  return {
    recent: validIds(local.recent).slice(0, recentLimit),
    favorites: validIds(local.favorites),
    registrations: [...new Set([...validIds(local.registrations), ...seed])],
    scheduleInitialized: true,
    comments: store.comments,
  }
}

export function useDiscoverActivity(events, initialRegistrations, accountId) {
  const eventIds = useMemo(() => new Set(events.map(({ id }) => id)), [events])
  const [store, setStore] = useState(readStore)
  const current = useRef(store)
  const changed = useRef(false)
  const activity = useMemo(() => selectActivity(store, accountId, eventIds, initialRegistrations),
    [store, accountId, eventIds, initialRegistrations])

  function setActivity(update) {
    changed.current = true
    const previous = current.current
    const { comments, ...activity } = update(selectActivity(previous, accountId, eventIds, initialRegistrations))
    const next = { comments, people: { ...previous.people, [accountId]: activity } }
    current.current = next
    setStore(next)
    if (!standalone && accountId !== "guest") writeDemoState("student", "discoverStore", next).catch(() => {})
  }

  useEffect(() => {
    if (standalone) return
    let active = true
    readDemoState().then(({ student }) => {
      const saved = student?.discoverStore
      if (active && !changed.current && saved?.people && saved?.comments) {
        current.current = saved
        setStore(saved)
      }
    }).catch(() => {})
    return () => { active = false }
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem(accountsKey, JSON.stringify(store))
    } catch {
      // The same UI state remains usable for this session.
    }
  }, [store])

  useEffect(() => {
    const restore = ({ key }) => {
      if (key === accountsKey || key === null) {
        current.current = readStore()
        setStore(current.current)
      }
    }
    window.addEventListener("storage", restore)
    return () => window.removeEventListener("storage", restore)
  }, [])

  const otherRegistrations = useMemo(() => {
    const counts = new Map()
    for (const id of ["student", "organizer", "reviewer"]) {
      if (id === accountId) continue
      const { registrations } = selectActivity(store, id, eventIds, initialRegistrations)
      for (const eventId of registrations) counts.set(eventId, (counts.get(eventId) ?? 0) + 1)
    }
    return counts
  }, [store, accountId, eventIds, initialRegistrations])

  return [activity, setActivity, otherRegistrations]
}
