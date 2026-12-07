import { useEffect, useRef, useState } from "react"
import { demoRequest, queueMutation, standalone } from "./demo-api.js"
import { appealRecords, clubFeedback, creditRecords, reviewEvents, siteFeedback, siteMessages } from "./management-data.js"

const storageKey = "tuantuan.workflows.v1"
const initial = {
  activities: reviewEvents, appeals: appealRecords, credits: creditRecords,
  clubFeedback, siteFeedback, messages: siteMessages, accounts: [],
}

const recordKey = (collection) => ["appeals", "credits"].includes(collection) ? "activityId" : "id"
function upsert(data, collection, record, key = recordKey(collection)) {
  const next = [...data[collection]]
  const index = next.findIndex((entry) => entry[key] === record[key])
  if (index < 0) next.unshift(record)
  else next[index] = { ...next[index], ...record }
  return { ...data, [collection]: next }
}

export function useDemoWorkflows() {
  const [data, setData] = useState(() => {
    try {
      return { ...initial, ...JSON.parse(localStorage.getItem(storageKey)) }
    } catch {
      return initial
    }
  })
  const dataRef = useRef(data)
  const outgoing = useRef(new Map())
  const saving = useRef(new Map())
  const [syncNotice, setSyncNotice] = useState("")

  function publish(path, value) {
    outgoing.current.set(path, value)
    saving.current.set(path, value)
    queueMutation(path, value).then(() => {
      if (outgoing.current.get(path) === value) outgoing.current.delete(path)
      setSyncNotice(outgoing.current.size ? "" : "数据已同步到本地后端。")
    }).catch(() => setSyncNotice("后端未连通，改动暂存在当前浏览器。"))
      .finally(() => { if (saving.current.get(path) === value) saving.current.delete(path) })
  }

  useEffect(() => {
    if (standalone) return
    let active = true
    async function refresh() {
      try {
        const remote = await demoRequest("workflows")
        if (!active) return
        for (const [path, value] of outgoing.current) {
          if (!saving.current.has(path)) publish(path, value)
        }
        let merged = dataRef.current
        for (const collection of Object.keys(initial)) {
          for (const [id, record] of Object.entries(remote[collection] ?? {})) {
            if (!outgoing.current.has(`workflows/${collection}/${id}`)) merged = upsert(merged, collection, record)
          }
        }
        dataRef.current = merged
        setData(merged)
      } catch { /* The browser copy remains usable if the API is unavailable. */ }
    }
    refresh()
    const timer = window.setInterval(refresh, 4000)
    return () => { active = false; window.clearInterval(timer) }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(data))
    } catch (error) {
      console.error("无法保存演示数据", error)
    }
  }, [data])

  function save(collection, record, key = recordKey(collection)) {
    if (collection === "accounts") record = { ...record, updatedAt: new Date().toISOString() }
    const next = upsert(dataRef.current, collection, record, key)
    dataRef.current = next
    setData(next)
    if (!standalone) publish(`workflows/${collection}/${encodeURIComponent(record[key])}`,
      next[collection].find((entry) => entry[key] === record[key]))
  }

  return { ...data, save, syncNotice }
}

export function demoId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function readDemoAttachment(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
