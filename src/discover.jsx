import { useEffect, useState } from "react"
import "./discover.css"
import { assetUrl } from "./components.jsx"
import { recentLimit } from "./discover-activity.js"
import { eventStatus, filterEvents, previewRecentIds } from "./discover-data.js"
import { DiscoverFilters, DiscoverSearch } from "./discover-controls.jsx"
import { DiscoverDetail } from "./discover-detail.jsx"
import { useDetailSelection } from "./detail-dialog.jsx"
import { EventCard } from "./event-card.jsx"
import { remainingSeats } from "./home-data.js"
import { useAppSettings } from "./app-settings.js"

function RecentEvents({ events, onOpen }) {
  return (
    <section className="discover-recent" aria-labelledby="discover-recent-title">
      <div className="section-heading"><h2 id="discover-recent-title">最近浏览</h2></div>
      <ul>
        {events.map(({ id, title, coverImage }) => (
          <li key={id}>
            <button
              type="button"
              className="discover-recent-cover"
              aria-label={`最近浏览：${title}`}
              title={title}
              onClick={(click) => onOpen(id, click.currentTarget)}
            >
              <img src={assetUrl(coverImage.src)} alt="" width={coverImage.width} height={coverImage.height} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function DiscoverPage({ events, activity, onActivityChange, filters, onFilterChange }) {
  const { hideClosed, accessibleFirst } = useAppSettings()
  const eventsById = new Map(events.map((event) => [event.id, event]))
  const [now, setNow] = useState(Date.now)
  const [detailId, showDetail, closeDetail] = useDetailSelection()

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  function openDetail(id, button) {
    onActivityChange((previous) => ({
      ...previous,
      recent: [id, ...previous.recent.filter((eventId) => eventId !== id)].slice(0, recentLimit),
    }))
    showDetail(id, button)
  }

  function toggleFavorite(id) {
    onActivityChange((previous) => ({
      ...previous,
      favorites: previous.favorites.includes(id)
        ? previous.favorites.filter((eventId) => eventId !== id)
        : [...previous.favorites, id],
    }))
  }

  function changeRegistration(event, registered) {
    const checkedAt = Date.now()
    setNow(checkedAt)
    if (registered && (eventStatus(event, checkedAt) !== "报名中" || remainingSeats(event) === 0)) {
      return false
    }
    onActivityChange((previous) => {
      const others = previous.registrations.filter((id) => id !== event.id)
      return { ...previous, registrations: registered ? [...others, event.id] : others }
    })
    return true
  }

  function addComment(id, text) {
    onActivityChange((previous) => ({
      ...previous,
      comments: { ...previous.comments, [id]: [...(previous.comments[id] ?? []), text] },
    }))
  }

  const recentIds = activity.recent.length ? activity.recent : previewRecentIds
  const filtered = filterEvents(events, filters, now).filter((event) =>
    !hideClosed || !["报名已截止", "已结束"].includes(eventStatus(event, now)))
  if (accessibleFirst) filtered.sort((left, right) =>
    Number(Boolean(right.accessibility?.details)) - Number(Boolean(left.accessibility?.details)))
  const details = eventsById.get(detailId)

  const isRegistered = (event) => activity.registrations.includes(event.id)
  const seats = (event) => Math.max(0, remainingSeats(event) - Number(isRegistered(event)))

  return (
    <main className="home discover-page inset-section" aria-labelledby="discover-title">
      <header className="discover-heading"><h1 id="discover-title">发现活动</h1></header>
      <DiscoverSearch query={filters.query} onChange={(value) => onFilterChange({ query: value })} />
      <RecentEvents events={recentIds.map((id) => eventsById.get(id))} onOpen={openDetail} />
      <DiscoverFilters filters={filters} onChange={onFilterChange} count={filtered.length} />

      <section className="popular-list discover-results" aria-label="活动列表">
        {filtered.length ? filtered.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            remaining={seats(event)}
            saved={activity.favorites.includes(event.id)}
            status={eventStatus(event, now)}
            registered={isRegistered(event)}
            onOpen={openDetail}
            onToggleFavorite={() => toggleFavorite(event.id)}
          />
        )) : <p className="discover-empty">没有符合条件的活动</p>}
      </section>

      {details && (
        <DiscoverDetail
          key={details.id}
          event={details}
          remaining={seats(details)}
          saved={activity.favorites.includes(details.id)}
          status={eventStatus(details, now)}
          registered={isRegistered(details)}
          comments={activity.comments[details.id] ?? []}
          onClose={closeDetail}
          onFavorite={() => toggleFavorite(details.id)}
          onRegistration={(value) => changeRegistration(details, value)}
          onComment={(text) => addComment(details.id, text)}
        />
      )}
    </main>
  )
}
