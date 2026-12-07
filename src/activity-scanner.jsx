import { useEffect, useRef, useState } from "react"
import jsQR from "jsqr"
import { useLanguage } from "./language.jsx"
import { demoRequest, standalone } from "./demo-api.js"

function activityCode(payload) {
  const value = payload.trim()
  try {
    const url = new URL(value)
    return url.searchParams.get("activity") ?? url.hash.match(/^#\/activity\/([^/?]+)$/)?.[1] ?? value
  } catch {
    return value
  }
}

export function ActivityScanner({ events, onOpen, onClose }) {
  const { t } = useLanguage()
  const dialog = useRef(null)
  const video = useRef(null)
  const lookup = useRef(null)
  const checking = useRef(false)
  const [camera, setCamera] = useState(true)
  const [status, setStatus] = useState("")
  const [invalid, setInvalid] = useState(false)

  lookup.current = async (payload) => {
    const code = activityCode(payload).toLowerCase()
    if (checking.current) return false
    const activity = events.find(({ id }) => id.toLowerCase() === code)
    if (!activity) {
      setInvalid(true)
      return false
    }
    if (!standalone) {
      checking.current = true
      try {
        await demoRequest(`catalog/${encodeURIComponent(activity.id)}`)
      } catch (error) {
        setStatus(error.status === 404 ? "活动未在后端目录中发布。" : "活动查询服务暂不可用。")
        return false
      } finally {
        checking.current = false
      }
    }
    if (!dialog.current?.open) return false
    dialog.current.close()
    onOpen(activity.id)
    return true
  }

  useEffect(() => {
    dialog.current.showModal()
  }, [])

  useEffect(() => {
    if (!camera) return
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("当前页面无法调用相机，请在浏览器中打开演示。")
      setCamera(false)
      return
    }

    let active = true
    let stream
    let frameTimer
    const canvas = document.createElement("canvas")
    const context = canvas.getContext("2d", { willReadFrequently: true })
    const player = video.current
    setStatus("相机启动中…")

    async function scan() {
      if (!active) return
      if (context && player.readyState >= 2 && player.videoWidth) {
        canvas.width = Math.min(player.videoWidth, 640)
        canvas.height = Math.round(player.videoHeight * canvas.width / player.videoWidth)
        context.drawImage(player, 0, 0, canvas.width, canvas.height)
        const frame = context.getImageData(0, 0, canvas.width, canvas.height)
        const result = jsQR(frame.data, frame.width, frame.height)
        if (result && await lookup.current(result.data)) return
      }
      if (active) frameTimer = window.setTimeout(scan, 175)
    }

    async function start() {
      try {
        const granted = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" } } })
        if (!active) {
          granted.getTracks().forEach((track) => track.stop())
          return
        }
        stream = granted
        player.srcObject = stream
        await player.play()
        if (!active) return
        setStatus("请将活动二维码放入取景框")
        scan()
      } catch {
        if (!active) return
        setStatus("无法打开相机。请检查相机权限或手动输入活动码。")
        setCamera(false)
      }
    }

    start()
    return () => {
      active = false
      window.clearTimeout(frameTimer)
      stream?.getTracks().forEach((track) => track.stop())
      player.srcObject = null
    }
  }, [camera])

  return (
    <dialog ref={dialog} className="discover-detail" aria-labelledby="scan-title" onClose={onClose}>
      <form className="management-form discover-detail-body" onSubmit={(event) => {
        event.preventDefault()
        lookup.current(new FormData(event.currentTarget).get("code"))
      }}>
        <h2 id="scan-title">{t("扫一扫")}</h2>
        {camera && <video ref={video} className="activity-scan-video" muted playsInline autoPlay />}
        <p role="status">{t(status)}</p>
        {!camera && <button type="button" className="discover-secondary" onClick={() => setCamera(true)}>{t("打开相机")}</button>}
        <label>{t("输入活动码")}<input name="code" placeholder={events[0]?.id} required onChange={() => setInvalid(false)} /></label>
        {invalid && <p role="alert">{t("活动码无效，请检查后重试。")}</p>}
        <div className="management-actions">
          <button type="button" className="discover-secondary" onClick={() => dialog.current.close()}>{t("关闭")}</button>
          <button type="submit" className="discover-primary">{t("打开活动")}</button>
        </div>
      </form>
    </dialog>
  )
}
