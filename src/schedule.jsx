import { useLanguage } from "./language.jsx"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { assetUrl, EventTime } from "./components.jsx"
import { shortDate } from "./home-data.js"

function TicketOutline({ width, height, seam }) {
  const inset = 0.65
  const right = width - inset
  const bottom = height - inset
  const corner = 11
  const notch = 9
  const path = [
    `M ${inset + corner} ${inset} H ${right - corner}`,
    `Q ${right} ${inset} ${right} ${inset + corner} V ${seam - notch}`,
    `A ${notch} ${notch} 0 0 0 ${right} ${seam + notch} V ${bottom - corner}`,
    `Q ${right} ${bottom} ${right - corner} ${bottom} H ${inset + corner}`,
    `Q ${inset} ${bottom} ${inset} ${bottom - corner} V ${seam + notch}`,
    `A ${notch} ${notch} 0 0 0 ${inset} ${seam - notch} V ${inset + corner}`,
    `Q ${inset} ${inset} ${inset + corner} ${inset} Z`,
  ].join(" ")

  return (
    <svg className="ticket-outline" viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false">
      <path className="ticket-shape" d={path} fill="white" stroke="currentColor" strokeWidth="1.25" />
      <line
        x1={inset + notch + 1.5}
        x2={right - notch - 1.5}
        y1={seam}
        y2={seam}
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
    </svg>
  )
}

function ScheduleTicket({ event, onActivate, active, preview }) {
  const card = useRef(null)
  const poster = useRef(null)
  const seam = useRef(null)
  const [outline, setOutline] = useState(null)
  const { title, department, schedule, coverImage, coverPosition = "50%", badgeLabel = "已报名" } = event

  useLayoutEffect(() => {
    const measure = () => {
      const { width, height, top } = card.current.getBoundingClientRect()
      const seamOffset = seam.current.getBoundingClientRect().top - top
      setOutline((previous) => {
        if (previous?.width === width && previous.height === height && previous.seam === seamOffset) {
          return previous
        }
        return { width, height, seam: seamOffset }
      })
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(card.current)
    observer.observe(poster.current)
    return () => observer.disconnect()
  }, [])

  return (
    <article className="ticket" ref={card} data-event={preview ? undefined : event.id} data-kind={event.kind}>
      {outline && <TicketOutline {...outline} />}
      <div className="ticket-poster" ref={poster}>
        <img
          src={assetUrl(coverImage.src)}
          width={coverImage.width}
          height={coverImage.height}
          alt={coverImage.alt}
          style={{ objectPosition: `center ${coverPosition}` }}
          draggable={false}
          decoding="async"
        />
        <time className="ticket-date" dateTime={schedule.startsAt.slice(0, 10)}>
          {shortDate(schedule.startsAt)}
        </time>
      </div>
      <div className="ticket-seam" ref={seam} aria-hidden="true" />
      <div className="ticket-details">
        <h3 className="event-title">{title}</h3>
        <div className="ticket-footer">
          <p className="ticket-meta">
            <span>{department}</span>
            <EventTime schedule={schedule} />
          </p>
          <span className="enrolled">{badgeLabel}</span>
        </div>
      </div>
      {onActivate && (
        <button
          className="ticket-open"
          type="button"
          aria-label={active ? `查看${title}详情` : `切换至${title}`}
          tabIndex={active ? 0 : -1}
          onClick={(click) => onActivate(event, click.currentTarget)}
        />
      )}
    </article>
  )
}

function closestTicket(rail) {
  const { left, width } = rail.getBoundingClientRect()
  const middle = left + width / 2
  const centers = Array.from(rail.children, (item) => {
    const box = item.getBoundingClientRect()
    return box.left + box.width / 2
  })
  return centers.reduce((best, center, index) => (
    Math.abs(center - middle) < Math.abs(centers[best] - middle) ? index : best
  ), 0)
}

function centerTicket(rail, index) {
  const slot = rail.children[index]
  if (!slot) return
  const frame = rail.getBoundingClientRect()
  const card = slot.getBoundingClientRect()
  const distance = card.left + card.width / 2 - frame.left - frame.width / 2
  if (Math.abs(distance) >= 0.5) rail.scrollTo({ left: rail.scrollLeft + distance })
}

export function TicketRail({
  events, activeEventId, onActiveEventChange, onOpen, loop = false,
  ariaLabel = "已报名的活动，使用左右方向键浏览",
}) {
  const rail = useRef(null)
  const scrollTimer = useRef(null)
  const first = loop && events.length > 1 ? 1 : 0

  function logicalIndex(slot) {
    return (slot - first + events.length) % events.length
  }

  useLayoutEffect(() => {
    const index = events.findIndex(({ id }) => id === activeEventId)
    if (index < 0) return
    clearTimeout(scrollTimer.current)
    const track = rail.current
    const slot = track.children[index + first]
    centerTicket(track, index + first)
    if (!loop) return

    const fitHeight = () => {
      const { paddingTop, paddingBottom } = getComputedStyle(track)
      const height = slot.getBoundingClientRect().height + Number.parseFloat(paddingTop) + Number.parseFloat(paddingBottom)
      track.style.setProperty("--ticket-rail-height", `${Math.ceil(height)}px`)
      track.scrollTop = 0
    }
    fitHeight()
    const observer = new ResizeObserver(fitHeight)
    observer.observe(slot)
    return () => observer.disconnect()
  }, [activeEventId, events, first, loop])

  useEffect(() => () => clearTimeout(scrollTimer.current), [])

  function trackCurrentTicket() {
    clearTimeout(scrollTimer.current)
    scrollTimer.current = setTimeout(() => {
      if (!rail.current) return
      const slot = closestTicket(rail.current)
      const index = logicalIndex(slot)
      if (slot !== index + first) centerTicket(rail.current, index + first)
      const event = events[index]
      if (event && event.id !== activeEventId) onActiveEventChange?.(event)
    }, 140)
  }

  function activateTicket(event, button) {
    if (activeEventId == null || event.id === activeEventId) {
      onOpen?.(event, button)
      return
    }
    centerTicket(rail.current, events.indexOf(event) + first)
    onActiveEventChange?.(event)
  }

  function handleKeys(event) {
    const { key, currentTarget } = event
    if (!events.length) return
    if (onOpen && event.target === currentTarget && key === "Enter") {
      onOpen(events[logicalIndex(closestTicket(currentTarget))], currentTarget)
      return
    }
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return

    event.preventDefault()
    if (event.target !== currentTarget) currentTarget.focus({ preventScroll: true })
    const closest = closestTicket(currentTarget)
    const last = first + events.length - 1
    const targets = {
      ArrowLeft: Math.max(0, closest - 1),
      ArrowRight: Math.min(currentTarget.children.length - 1, closest + 1),
      Home: first,
      End: last,
    }
    const index = logicalIndex(targets[key])
    centerTicket(currentTarget, index + first)
    if (events[index].id !== activeEventId) onActiveEventChange?.(events[index])
  }

  function previewTicket(event) {
    return (
      <li className="ticket-slot" data-preview={event.id} aria-hidden="true" onClick={() => activateTicket(event)}>
        <ScheduleTicket event={event} preview />
      </li>
    )
  }

  return (
    <ul
      ref={rail}
      className="ticket-rail"
      role="list"
      aria-label={ariaLabel}
      tabIndex={0}
      onKeyDown={handleKeys}
      onScroll={onActiveEventChange || first ? trackCurrentTicket : undefined}
    >
      {first > 0 && previewTicket(events.at(-1))}
      {events.map((event) => (
        <li key={event.id} className="ticket-slot">
          <ScheduleTicket event={event} onActivate={onOpen ? activateTicket : undefined} active={activeEventId == null || event.id === activeEventId} />
        </li>
      ))}
      {first > 0 && previewTicket(events[0])}
    </ul>
  )
}

export function Schedule({ events, onOpen }) {
  const { t } = useLanguage()
  const [expanded, setExpanded] = useState(false)
  return (
    <section className="home-section schedule" aria-labelledby="schedule-title">
      <div className="section-heading">
        <h2 id="schedule-title">{t("我的日程")}</h2>
        <button className="schedule-action" type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {t(expanded ? "收起日程" : "全部日程")}
          <svg viewBox="0 0 8 12" aria-hidden="true" focusable="false">
            <path d="m2 2 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      {expanded && events.length > 0 ? (
        <ul className="management-list inset-section">
          {events.map(({ id, title, schedule }) => (
            <li key={id}>
              <button type="button" className="management-record management-record-link"
                onClick={(event) => onOpen(id, event.currentTarget)}>
                <strong>{title}</strong> · <EventTime schedule={schedule} showDate />
              </button>
            </li>
          ))}
        </ul>
      ) : events.length > 0
        ? <TicketRail events={events} onOpen={(event, button) => onOpen(event.id, button)} />
        : <p className="inset-section discover-empty">暂无已报名的活动</p>}
    </section>
  )
}
