import { ChevronLeft, ChevronRight, Clock, MapPin } from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"
import { assetUrl, EventTime } from "./components.jsx"
import { spacePlaces } from "./space-data.js"

const buildings = [
  [42, 94, 62, 16], [52, 113, 43, 13], [201, 48, 64, 23], [216, 136, 48, 15],
  [212, 158, 54, 14], [134, 44, 29, 20], [143, 88, 30, 17], [27, 169, 38, 16], [270, 14, 32, 16],
]
const orbitOffsets = [-2, -1, 0, 1, 2]
const orbitStride = 116
const turnDuration = 180

function CampusDrawing({ events, activeEvent, onSelectVenue, preview = false }) {
  const pattern = useId()
  const venues = new Set(events.map(({ venue }) => venue))
  const location = spacePlaces[activeEvent?.venue]
  const fullView = location ? `${location[0] - 64} ${location[1] - 134} 128 240` : "70 -18 128 240"

  return (
    <svg
      className="space-map-drawing"
      viewBox={preview ? "0 32 320 156" : fullView}
      preserveAspectRatio="xMidYMid slice"
      role={preview ? undefined : "img"}
      aria-label={preview ? undefined : location ? `校园地点示意图，标记${activeEvent.venue}` : "校园地点示意图"}
      aria-hidden={preview ? true : undefined}
    >
      <defs>
        <pattern id={pattern} width="34" height="30" patternTransform="rotate(-12)" patternUnits="userSpaceOnUse">
          <rect x="3" y="3" width="11" height="8" rx="1" fill="#d6ddda" />
          <rect x="18" y="4" width="11" height="16" rx="1" fill="#dbe1dd" />
          <path d="M0 0H34M0 0V30" stroke="white" strokeWidth="2" />
        </pattern>
      </defs>
      <rect x="-100" y="-130" width="520" height="460" fill="#e7ede7" />
      <rect x="-100" y="-130" width="520" height="460" fill={`url(#${pattern})`} />
      <path d="M0 10Q70 0 139 22L106 75 18 83Z M170 125Q240 89 320 116V200H167Z" fill="#d2e6c8" />
      <path d="M-10 157Q68 191 121 145T230 116T340 93" fill="none" stroke="#afd9ed" strokeWidth="12" />
      <g fill="#d5d8d9" stroke="#fff" strokeWidth="2">
        {buildings.map(([x, y, width, height]) => <rect key={x} {...{ x, y, width, height }} rx="2" />)}
      </g>
      <path d="M-5 89L77 78 140 73 228 87 325 70M121 -5L113 72 126 111 141 206M180 -5L187 83 183 147 197 201M0 137L100 135 185 123 320 130" fill="none" stroke="white" strokeWidth="6" />
      {!preview && (
        <g fill="#62826b" fontSize="8">
          <text x="18" y="32">校园绿地</text>
          <text x="145" y="184">南校区</text>
        </g>
      )}
      {Object.entries(spacePlaces).map(([name, [x, y]]) => {
        const selected = activeEvent?.venue === name
        const marked = venues.has(name)
        const selectable = onSelectVenue && marked && !selected
        return (
          <g
            key={name}
            data-marked={(preview ? marked : selected) ? name : undefined}
            className={selectable ? "space-map-pin-selectable" : undefined}
            onClick={selectable ? () => onSelectVenue(name) : undefined}
          >
            {marked && (
              <>
                <circle cx={x} cy={y} r={selected ? 11 : 8} fill="#de3048" opacity=".23" />
                <circle cx={x} cy={y} r="4.5" fill="#de3048" stroke="white" strokeWidth="1.5" />
              </>
            )}
            <text x={x} y={y + 14} textAnchor="middle" fill="#354351" fontSize="8.5" stroke="white" strokeWidth="2.5" paintOrder="stroke">{name}</text>
          </g>
        )
      })}
    </svg>
  )
}

export function MapPreview({ events, onOpen }) {
  const count = new Set(events.map(({ venue }) => venue).filter(Boolean)).size
  return (
    <button className="space-map-preview" type="button" onClick={onOpen}>
      <span className="space-map-preview-title">
        <strong><MapPin size={17} aria-hidden="true" />活动地图</strong>
        <span>{count} 处地点<ChevronRight size={16} aria-hidden="true" /></span>
      </span>
      <CampusDrawing events={events} preview />
    </button>
  )
}

export function SpaceMap({ day, events, initialEventId, onBack }) {
  const [activeId, setActiveId] = useState(initialEventId)
  const [drag, setDrag] = useState(0)
  const [turn, setTurn] = useState(null)
  const gesture = useRef(null)
  const ignoreClick = useRef(false)
  const index = Math.max(0, events.findIndex(({ id }) => id === activeId))
  const event = events[index]
  const multiple = events.length > 1
  const neighbor = (offset) => events[(index + offset + events.length * 2) % events.length]

  useEffect(() => {
    if (!turn) return
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : turnDuration
    const timer = window.setTimeout(() => {
      setActiveId(turn.id)
      setTurn(null)
    }, delay)
    return () => window.clearTimeout(timer)
  }, [turn])

  function step(direction) {
    if (!multiple || turn) return
    setDrag(0)
    setTurn({ id: neighbor(direction).id, direction })
  }

  function useArrow(event) {
    if (!multiple || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return
    event.preventDefault()
    step(event.key === "ArrowRight" ? 1 : -1)
  }

  function beginSwipe(event) {
    if (!multiple || turn || !event.isPrimary || event.button !== 0) return
    ignoreClick.current = false
    gesture.current = { pointerId: event.pointerId, start: event.clientX, dragging: false }
  }

  function moveSwipe(event) {
    const pending = gesture.current
    if (pending?.pointerId !== event.pointerId) return
    const distance = event.clientX - pending.start
    if (!pending.dragging && Math.abs(distance) < 6) return
    if (!pending.dragging) {
      pending.dragging = true
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    setDrag(Math.max(1 - orbitStride, Math.min(orbitStride - 1, distance)))
  }

  function finishSwipe(event) {
    const pending = gesture.current
    if (pending?.pointerId !== event.pointerId) return
    const distance = event.clientX - pending.start
    ignoreClick.current = pending.dragging
    cancelSwipe(event)
    if (Math.abs(distance) > 24) step(distance > 0 ? -1 : 1)
  }

  function cancelSwipe(event) {
    if (gesture.current?.pointerId !== event.pointerId) return
    gesture.current = null
    setDrag(0)
  }

  function selectVenue(venue) {
    const item = events.find((item) => item.venue === venue)
    if (item && !turn) setActiveId(item.id)
  }

  const orbitShift = turn ? -turn.direction * orbitStride : drag
  const mappedVenue = Boolean(spacePlaces[event?.venue])

  return (
    <>
      <div className="space-map-panel">
        <CampusDrawing events={events} activeEvent={event} onSelectVenue={selectVenue} />
      </div>
      <div className="space-map-mist" aria-hidden="true" />
      <header className="space-map-toolbar">
        <button className="space-icon-button" type="button" aria-label="返回" onClick={onBack}>
          <ChevronLeft size={21} aria-hidden="true" />
        </button>
        <h1 id="space-map-title" tabIndex={-1}>活动地图</h1>
        <time className="space-map-date" dateTime={day}>{Number(day.slice(5, 7))} 月 {Number(day.slice(8))} 日</time>
      </header>
      {event ? (
        <section className="space-map-picker" aria-label="当天活动" onKeyDown={useArrow}>
          <div
            className="space-map-photos"
            data-multiple={multiple}
            onPointerDown={beginSwipe}
            onPointerMove={moveSwipe}
            onPointerUp={finishSwipe}
            onPointerCancel={cancelSwipe}
            onPointerLeave={(event) => {
              if (!gesture.current?.dragging) cancelSwipe(event)
            }}
          >
            <div
              className="space-map-orbit"
              data-turning={Boolean(turn)}
              style={{ transform: `translateX(${orbitShift}px)`, "--orbit-duration": `${turnDuration}ms` }}
            >
              {(multiple ? orbitOffsets : [0]).map((offset) => {
                const item = neighbor(offset)
                const position = offset + orbitShift / orbitStride
                const distance = Math.min(Math.abs(position), 1.7)
                const cover = (
                  <img
                    src={assetUrl(item.coverImage.src)}
                    alt=""
                    draggable={false}
                    style={{ objectPosition: `center ${item.coverPosition ?? "50%"}` }}
                  />
                )
                const style = {
                  left: `calc(50% + ${offset * orbitStride}px)`,
                  opacity: Math.max(.14, 1 - .63 * distance),
                  zIndex: Math.round(10 - 4 * distance),
                  transform: `translateX(-50%) translate3d(0, ${44 * distance}px, ${-94 * distance}px) rotateY(${-20 * position}deg) scale(${1 - .2 * distance})`,
                }
                return Math.abs(offset) === 1 ? (
                  <button
                    className="space-map-photo"
                    type="button"
                    key={offset}
                    tabIndex={-1}
                    aria-label={`切换至${item.title}`}
                    style={style}
                    onClick={(click) => {
                      if (!ignoreClick.current || click.detail === 0) step(Math.sign(offset))
                    }}
                  >
                    {cover}
                  </button>
                ) : <div key={offset} className="space-map-photo" aria-hidden="true" style={style}>{cover}</div>
              })}
            </div>
          </div>
          <div className="space-map-selection">
            {multiple && (
              <button className="space-icon-button" type="button" aria-label="上一个活动" onClick={() => step(-1)}>
                <ChevronLeft size={19} aria-hidden="true" />
              </button>
            )}
            <div className="space-map-event" aria-live="polite">
              <h2>{event.title}</h2>
              <p><Clock size={15} aria-hidden="true" /><span><EventTime schedule={event.schedule} /></span></p>
              <p className={mappedVenue ? "space-sr" : undefined}><MapPin size={15} aria-hidden="true" /><span>{event.venue}</span></p>
            </div>
            {multiple && (
              <button className="space-icon-button" type="button" aria-label="下一个活动" onClick={() => step(1)}>
                <ChevronRight size={19} aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      ) : <p className="space-empty space-map-empty">当天暂无活动</p>}
    </>
  )
}
