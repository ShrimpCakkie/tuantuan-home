import { createContext, useContext, useLayoutEffect } from "react"

export const AppSettings = createContext({})
export const useAppSettings = () => useContext(AppSettings)

export function formatClock(value, format) {
  const match = /^(\d{2}):(\d{2})$/.exec(value)
  if (!match || format !== "12h") return value
  const hour = Number(match[1])
  return `${hour < 12 ? "上午" : "下午"} ${hour % 12 || 12}:${match[2]}`
}

export function noticesEnabled(settings, now = new Date()) {
  if (settings.systemNotices === false) return false
  if (!settings.quietHours) return true
  const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Shanghai", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(now)
  const { quietStart, quietEnd } = settings
  return !(quietStart < quietEnd ? clock >= quietStart && clock < quietEnd : clock >= quietStart || clock < quietEnd)
}

export function useGlobalDisplay(settings) {
  const { textSize, contrast, focus, motion, readableSpacing, captions } = settings
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.textSize = textSize ?? "standard"
    for (const [name, enabled] of Object.entries({ contrast, focus, motion, spacing: readableSpacing })) {
      root.toggleAttribute(`data-${name}`, Boolean(enabled))
    }
  }, [textSize, contrast, focus, motion, readableSpacing])

  useLayoutEffect(() => {
    function setCaptions() {
      for (const video of document.querySelectorAll("video")) {
        const tracks = Array.from(video.textTracks).filter(({ kind }) => kind === "captions" || kind === "subtitles")
        if (captions && tracks.length && !tracks.some(({ mode }) => mode === "showing")) tracks[0].mode = "showing"
      }
    }
    if (!captions) return
    setCaptions()
    const observer = new MutationObserver(setCaptions)
    observer.observe(document.body, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [captions])
}
