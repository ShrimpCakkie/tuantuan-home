import { useEffect, useState } from "react"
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
      records: { ...previous.records, [role]: { ...previous.records[role], [field]: value } },
    }))
    const stored = field === "feedback" ? value : JSON.stringify(value)
    return persist(profileStorageKeys(role)[field], stored)
  }

  return {
    ...session,
    ...records[role],
    studentName: records.student.profile.displayName,
    profiles: records,
    signIn: (nextRole) => setSession({ role: nextRole, signedIn: true }),
    signOut: () => setSession({ role, signedIn: false }),
    saveProfile: (record) => save("profile", resolveProfile(role, record)),
    changeSetting: (name, value) => save("settings", { ...records[role].settings, [name]: value }),
    resetSettings: () => save("settings", resolveSettings(role)),
    saveFeedback: (value) => save("feedback", value),
  }
}
