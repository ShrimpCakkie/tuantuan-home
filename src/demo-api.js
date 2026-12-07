const pending = new Map()
let snapshot

export const standalone = location.protocol === "file:"

export async function demoRequest(path, method = "GET", value) {
  if (standalone) throw new Error("离线演示")
  const response = await fetch(`/api/${path}`, {
    method,
    headers: value === undefined ? { Accept: "application/json" } : { "Content-Type": "application/json" },
    body: value === undefined ? undefined : JSON.stringify(value),
  })
  if (!response.ok) {
    const error = new Error("演示服务请求失败")
    error.status = response.status
    throw error
  }
  return response.status === 204 ? undefined : response.json()
}

export function readDemoState() {
  snapshot ??= demoRequest("demo-state")
    .finally(() => { snapshot = undefined })
  return snapshot
}

export function writeDemoState(role, field, value) {
  return queueMutation(`demo-state/${role}/${field}`, value)
}

export function queueMutation(path, value) {
  const next = (pending.get(path) ?? Promise.resolve()).catch(() => {})
    .then(() => demoRequest(path, "PUT", value))
  pending.set(path, next)
  const cleanup = () => { if (pending.get(path) === next) pending.delete(path) }
  next.then(cleanup, cleanup)
  return next
}
