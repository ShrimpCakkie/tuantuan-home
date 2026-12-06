import { useEffect, useRef, useState } from "react"
import { readDemoState, writeDemoState } from "./demo-api.js"
import {
  profileSessionKey, profileStorageKeys, profileStorageNames, readProfileState, resolveProfile, resolveSettings,
} from "./profile-data.js"

function browserStorage() {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

function persist(key, value) {
  const storage = browserStorage()
  if (!storage) return false
  try {
    storage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

export function useProfileState() {
  const [state, setState] = useState(() => readProfileState(browserStorage()))
  const { session, records } = state
  const { role } = session
  const dirty = useRef(new Set())
  const [syncStatus, setSyncStatus] = useState("")

  useEffect(() => {
    let active = true
    readDemoState().then((remote) => {
      if (!active) return
      setState((previous) => {
        const merged = { ...previous.records }
        for (const [account, record] of Object.entries(previous.records)) {
          const saved = remote[account] ?? {}
          merged[account] = { ...record }
          if (typeof saved.profileUpdatedAt === "string") merged[account].profileUpdatedAt = saved.profileUpdatedAt
          for (const field of ["profile", "settings", "feedback"]) {
            if (!Object.hasOwn(saved, field) || dirty.current.has(`${account}:${field}`)) continue
            merged[account][field] = field === "profile" ? resolveProfile(account, saved[field])
              : field === "settings" ? resolveSettings(account, saved[field]) : saved[field]
          }
        }
        return { ...previous, records: merged }
      })
    }).catch(() => { if (active) setSyncStatus("后端暂不可用，当前使用浏览器数据。") })
    return () => { active = false }
  }, [])

  useEffect(() => {
    function restore(event) {
      if (event.storageArea === browserStorage() && (event.key === null || profileStorageNames.has(event.key))) {
        setState(readProfileState(browserStorage()))
      }
    }
    window.addEventListener("storage", restore)
    return () => window.removeEventListener("storage", restore)
  }, [])

  function setSession(next) {
    setState((previous) => ({ ...previous, session: next }))
    return persist(profileSessionKey, JSON.stringify(next))
  }

  function save(field, value) {
    if (!session.signedIn) return false
    setState((previous) => ({
      ...previous,
      records: { ...previous.records, [role]: {
        ...previous.records[role], [field]: value,
        ...(field === "profile" && { profileUpdatedAt: new Date().toISOString() }),
      } },
    }))
    const stored = field === "feedback" ? value : JSON.stringify(value)
    const cached = persist(profileStorageKeys(role)[field], stored)
    dirty.current.add(`${role}:${field}`)
    writeDemoState(role, field, value).then(
      () => setSyncStatus("已同步到本地后端。"),
      () => setSyncStatus(cached ? "后端保存失败，已保存在浏览器。" : "保存失败，请重试。"),
    )
    return cached
  }

  return {
    ...session,
    ...records[role],
    studentName: records.student.profile.displayName,
    profiles: records,
    syncStatus,
    signIn: (nextRole) => setSession({ role: nextRole, signedIn: true }),
    signOut: () => setSession({ role, signedIn: false }),
    saveProfile: (record) => save("profile", resolveProfile(role, record)),
    changeSetting: (name, value) => save("settings", { ...records[role].settings, [name]: value }),
    resetSettings: () => save("settings", resolveSettings(role)),
    saveFeedback: (value) => save("feedback", value),
  }
}
