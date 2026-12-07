import { useEffect, useRef, useState } from "react"
import { readDemoState, standalone, writeDemoState } from "./demo-api.js"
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

export function useProfileState(accounts) {
  const [state, setState] = useState(() => readProfileState(browserStorage()))
  const { session, records } = state
  const accountId = session.accountId ?? session.role
  const configured = accounts.find(({ id }) => id === accountId)
  const role = configured?.roles ? (configured.roles.find((entry) => entry !== "student") ?? "student") : session.role
  const signedIn = session.signedIn && configured?.active !== false
  const dirty = useRef(new Set())
  const [syncNotice, setSyncNotice] = useState("")

  useEffect(() => {
    if (standalone) return
    let active = true
    readDemoState().then((remote) => {
      if (!active) return
      setState((previous) => {
        const records = Object.fromEntries(Object.entries(previous.records).map(([account, local]) => {
          const next = { ...local }
          if (typeof remote[account]?.profileUpdatedAt === "string" && !dirty.current.has(`${account}:profile`))
            next.profileUpdatedAt = remote[account].profileUpdatedAt
          for (const field of ["profile", "settings", "feedback"]) {
            const value = remote[account]?.[field]
            if (value === undefined || dirty.current.has(`${account}:${field}`)) continue
            next[field] = field === "profile" ? resolveProfile(account, value) : value
          }
          return [account, next]
        }))
        return { ...previous, records }
      })
    }).catch(() => { if (active) setSyncNotice("后端暂不可用，当前使用浏览器数据。") })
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
    if (!signedIn) return false
    setState((previous) => ({
      ...previous,
      records: { ...previous.records, [accountId]: {
        ...previous.records[accountId], [field]: value,
        ...(field === "profile" && { profileUpdatedAt: new Date().toISOString() }),
      } },
    }))
    const stored = field === "feedback" ? value : JSON.stringify(value)
    const cached = persist(profileStorageKeys(accountId)[field], stored)
    dirty.current.add(`${accountId}:${field}`)
    if (!standalone) writeDemoState(accountId, field, value).then(
      () => setSyncNotice("已同步到本地后端。"),
      () => setSyncNotice(cached ? "后端保存失败，已保存到浏览器。" : "保存失败，请重试。"),
    )
    return cached
  }

  return {
    ...session,
    ...records[accountId],
    settings: resolveSettings(role, records[accountId].settings),
    syncNotice,
    role,
    accountId,
    signedIn,
    studentName: records.student.profile.displayName,
    profiles: records,
    signIn: (nextRole) => accounts.find(({ id }) => id === nextRole)?.active === false
      ? null : setSession({ role: nextRole, accountId: nextRole, signedIn: true }),
    signOut: () => setSession({ role, accountId, signedIn: false }),
    saveProfile: (record) => save("profile", resolveProfile(accountId, record)),
    changeSetting: (name, value) => save("settings", { ...records[accountId].settings, [name]: value }),
    resetSettings: () => save("settings", resolveSettings(role)),
    saveFeedback: (value) => save("feedback", value),
  }
}
