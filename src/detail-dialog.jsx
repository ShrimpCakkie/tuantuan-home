import { X } from "lucide-react"
import { useLayoutEffect, useRef, useState } from "react"

export function useDetailSelection() {
  const [detail, setDetail] = useState(null)
  const returnTo = useRef(null)

  function openDetail(value, button) {
    returnTo.current = { button, scrollTop: window.scrollY }
    setDetail(value)
  }

  function closeDetail() {
    const previous = returnTo.current
    setDetail(null)
    window.requestAnimationFrame(() => {
      if (previous?.button?.isConnected) {
        window.scrollTo(0, previous.scrollTop)
        previous.button.focus({ preventScroll: true })
      }
    })
  }

  return [detail, openDetail, closeDetail]
}

export function DetailDialog({ labelledBy, onClose, children }) {
  const dialog = useRef(null)
  const close = useRef(null)

  useLayoutEffect(() => {
    dialog.current.showModal()
    close.current.focus({ preventScroll: true })
  }, [])

  return (
    <dialog ref={dialog} className="discover-detail" aria-labelledby={labelledBy} onClose={onClose}>
      <button ref={close} className="discover-close" type="button" aria-label="关闭详情" onClick={() => dialog.current.close()}>
        <X size={21} aria-hidden="true" />
      </button>
      {children}
    </dialog>
  )
}
