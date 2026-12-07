import { useAppSettings } from "./app-settings.js"
import { useLanguage } from "./language.jsx"
import { ArrowLeft, Heart } from "lucide-react"
import { useEffect, useState } from "react"
import "./discover.css"
import { assetUrl } from "./components.jsx"
import { demoId } from "./demo-workflows.js"
import { recentLimit } from "./discover-activity.js"
import { eventStatus, filterEvents, previewRecentIds } from "./discover-data.js"
import { DiscoverFilters, DiscoverSearch } from "./discover-controls.jsx"
import { DiscoverDetail } from "./discover-detail.jsx"
import { useDetailSelection } from "./detail-dialog.jsx"
import { EventCard } from "./event-card.jsx"
import { remainingSeats } from "./home-data.js"

function RecentEvents({ events, onOpen }) {
  const { t } = useLanguage()
  return (
    <section className="discover-recent" aria-labelledby="discover-recent-title">
      <div className="section-heading"><h2 id="discover-recent-title">{t("最近浏览")}</h2></div>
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

export function useDiscoverDetails(events, activity, onActivityChange, workflows, accountId, otherRegistrations) {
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
    if (!accountId) return false
    const checkedAt = Date.now()
    setNow(checkedAt)
    if (registered && (eventStatus(event, checkedAt) !== "报名中" || remainingSeats(event) <= (otherRegistrations.get(event.id) ?? 0))) {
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

  const details = eventsById.get(detailId)
  const isRegistered = (event) => activity.registrations.includes(event.id)
  const seats = (event) => Math.max(0, remainingSeats(event) - (otherRegistrations.get(event.id) ?? 0) - Number(isRegistered(event)))

  return {
    openDetail,
    cardProps(event) {
      return {
        remaining: seats(event),
        saved: activity.favorites.includes(event.id),
        status: eventStatus(event, now),
        registered: isRegistered(event),
        onOpen: openDetail,
        onToggleFavorite: () => toggleFavorite(event.id),
      }
    },
    now,
    dialog: details ? (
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
          signedIn={Boolean(accountId)}
          onAccommodation={accountId ? (body) => workflows.save("clubFeedback", {
            id: demoId(), accountId, activityId: details.id, title: "参与便利措施", target: details.title,
            body, kind: "便利措施申请", status: "待处理", private: true,
          }) : undefined}
          onFeedback={accountId && details.clubId === "photography" ? (body) => workflows.save("clubFeedback", {
            id: demoId(), accountId, activityId: details.id, title: body.slice(0, 32), target: details.title,
            body, kind: "活动反馈", status: "待处理",
          }) : undefined}
          feedback={workflows.clubFeedback.filter((entry) => entry.activityId === details.id && entry.accountId === accountId)}
        />
    ) : null,
  }
}

export function DiscoverPage({ events, activity, details, filters, onFilterChange }) {
  const { t } = useLanguage()
  const { hideClosed, accessibleFirst } = useAppSettings()
  const [showFavorites, setShowFavorites] = useState(false)
  const recentIds = activity.recent.length ? activity.recent : previewRecentIds
  const recent = recentIds.map((id) => events.find((event) => event.id === id)).filter(Boolean)
  const visible = showFavorites
    ? events.filter(({ id }) => activity.favorites.includes(id))
    : filterEvents(events, filters, details.now).filter((event) =>
      !hideClosed || !["报名已截止", "已结束"].includes(eventStatus(event, details.now)))
  if (accessibleFirst && !showFavorites) visible.sort((a, b) =>
    Number(Boolean(b.accessibility?.details)) - Number(Boolean(a.accessibility?.details)))

  function switchView(favorites) {
    setShowFavorites(favorites)
    window.scrollTo(0, 0)
  }

  return (
    <main className="home discover-page inset-section" aria-labelledby="discover-title">
      <header className="discover-heading">
        {showFavorites && (
          <button className="discover-heading-action" type="button" onClick={() => switchView(false)}>
            <ArrowLeft size={18} aria-hidden="true" /> {t("返回")}
          </button>
        )}
        <h1 id="discover-title">{t(showFavorites ? "我的收藏" : "发现活动")}</h1>
        {!showFavorites && (
          <button className="discover-heading-action" type="button" onClick={() => switchView(true)}>
            <Heart size={17} aria-hidden="true" /> {t("我的收藏")}
          </button>
        )}
      </header>
      {!showFavorites && (
        <>
          <DiscoverSearch query={filters.query} onChange={(value) => onFilterChange({ query: value })} />
          <RecentEvents events={recent} onOpen={details.openDetail} />
          <DiscoverFilters filters={filters} onChange={onFilterChange} count={visible.length} />
        </>
      )}
      <section className="popular-list discover-results" aria-label={showFavorites ? "收藏列表" : "活动列表"}>
        {visible.length ? visible.map((event) => (
          <EventCard key={event.id} event={event} {...details.cardProps(event)} />
        )) : <p className="discover-empty">{t(showFavorites ? "还没有收藏的活动" : "没有符合条件的活动")}</p>}
      </section>
    </main>
  )
}
