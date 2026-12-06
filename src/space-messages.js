import { useEffect, useRef, useState } from "react"
import { readDemoState, writeDemoState } from "./demo-api.js"
import { photographyGreeting, photographyReply, spaceNotices } from "./space-data.js"

const noticePrefix = "club.notice."
const conversationKey = "club.photography.thread"

function readMessages() {
  let messages = [photographyGreeting]
  const read = []
  try {
    for (const { id } of spaceNotices) {
      if (window.localStorage.getItem(noticePrefix + id) === "read") read.push(id)
    }
    const saved = JSON.parse(window.localStorage.getItem(conversationKey))
    if (Array.isArray(saved) && saved.length && saved.every((m) => typeof m?.text === "string" && typeof m.mine === "boolean")) {
      messages = saved
    }
  } catch {
    // The prototype still has an in-memory conversation.
  }
  return { read, messages }
}

export function useSpaceMessages() {
  const [state, setState] = useState(readMessages)
  const current = useRef(state)
  const changed = useRef(false)

  function replace(next) {
    current.current = next
    setState(next)
  }

  useEffect(() => {
    let active = true
    readDemoState().then(({ student }) => {
      const saved = student?.messages
      if (active && !changed.current && Array.isArray(saved?.read) && Array.isArray(saved?.messages) &&
          saved.messages.length && saved.messages.every((item) => typeof item?.text === "string" && typeof item.mine === "boolean")) {
        replace({ read: spaceNotices.map(({ id }) => id).filter((id) => saved.read.includes(id)), messages: saved.messages })
      }
    }).catch(() => {})
    return () => { active = false }
  }, [])

  function update(transform) {
    const next = transform(current.current)
    if (next === current.current) return
    changed.current = true
    replace(next)
    writeDemoState("student", "messages", next).catch(() => {})
  }

  useEffect(() => {
    try {
      for (const { id } of spaceNotices) {
        const key = noticePrefix + id
        if (state.read.includes(id)) window.localStorage.setItem(key, "read")
        else if (window.localStorage.getItem(key) === "read") window.localStorage.removeItem(key)
      }
      const thread = JSON.stringify(state.messages)
      if (window.localStorage.getItem(conversationKey) !== thread) {
        window.localStorage.setItem(conversationKey, thread)
      }
    } catch {
      // Updates can still be used until the current page is closed.
    }
  }, [state])

  useEffect(() => {
    const restore = ({ key }) => {
      if (!key || key === conversationKey || key.startsWith(noticePrefix)) replace(readMessages())
    }
    window.addEventListener("storage", restore)
    return () => window.removeEventListener("storage", restore)
  }, [])

  function markRead(id) {
    update((previous) => previous.read.includes(id) ? previous : { ...previous, read: [...previous.read, id] })
  }

  function send(input) {
    const text = input.trim()
    if (!text) return
    const reply = photographyReply(text)
    const at = Date.now()
    update((previous) => {
      const messages = [...previous.messages, { mine: true, text, at }]
      if (reply) messages.push({ mine: false, text: reply, at })
      return { ...previous, messages }
    })
  }

  return { ...state, unread: spaceNotices.length - state.read.length, markRead, send }
}
