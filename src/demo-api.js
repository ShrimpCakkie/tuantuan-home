const pending = new Map()
let snapshot

export function readDemoState() {
  snapshot ??= fetch("/api/demo-state", { headers: { Accept: "application/json" } })
    .then((response) => {
      if (!response.ok) throw new Error("无法读取演示数据")
      return response.json()
    })
    .finally(() => { snapshot = undefined })
  return snapshot
}

export function writeDemoState(role, field, value) {
  const path = `/api/demo-state/${role}/${field}`
  const next = (pending.get(path) ?? Promise.resolve()).catch(() => {}).then(async () => {
    const response = await fetch(path, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(value),
    })
    if (!response.ok) throw new Error("无法同步演示数据")
  })
  pending.set(path, next)
  const cleanup = () => { if (pending.get(path) === next) pending.delete(path) }
  next.then(cleanup, cleanup)
  return next
}
