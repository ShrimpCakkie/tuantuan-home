import { useEffect, useLayoutEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import "./app.css"
import { AdminPage } from "./admin.jsx"
import { adminTabs, campusTabs, resolveAppRoute } from "./app-routes.js"
import { AssistantPage } from "./assistant.jsx"
import { BottomDock } from "./bottom-dock.jsx"
import { assetUrl, HeartIcon, Portrait } from "./components.jsx"
import { useDiscoverActivity } from "./discover-activity.js"
import { buildDiscover, defaultFilters } from "./discover-data.js"
import { DiscoverPage } from "./discover.jsx"
import { EventCard } from "./event-card.jsx"
import { buildHome, campusDay, shortDate } from "./home-data.js"
import { ManagementSpace } from "./management-space.jsx"
import { useProfileState } from "./profile-state.js"
import { ProfilePage } from "./profile.jsx"
import { Schedule } from "./schedule.jsx"
import { readSpaceRoute, SpacePage } from "./space.jsx"
import { useSpaceMessages } from "./space-messages.js"
import { AppSettings, noticesEnabled, useGlobalDisplay } from "./app-settings.js"

const formatNumber = new Intl.NumberFormat("zh-CN")
const starPath = "M8.24 .25L10.24 4.98L15.36 5.42C15.72 5.45 15.86 5.9 15.59 6.13L11.7 9.5L12.87 14.5C12.95 14.85 12.57 15.13 12.27 14.94L7.87 12.29L3.46 14.94C3.16 15.12 2.78 14.85 2.86 14.5L4.03 9.5L.14 6.13C-.13 5.9 .01 5.45 .37 5.42L5.49 4.98L7.49 .25C7.63 -.08 8.1 -.08 8.24 .25Z"

function Header({ studentName }) {
  return (
    <header className="home-header">
      <Portrait file="zhou.jpg" isHeader />
      <h1>你好，{studentName}。</h1>
      <button className="scan-action" type="button" aria-label="扫码" disabled>
        <img src={assetUrl("scan.svg")} alt="" width="22" height="21" />
      </button>
    </header>
  )
}

function Popular({ events }) {
  return (
    <section className="home-section inset-section" aria-labelledby="popular-title">
      <div className="section-heading"><h2 id="popular-title">近期热门</h2></div>
      <div className="popular-list">
        {events.map((event) => <EventCard key={event.id} event={event} />)}
      </div>
      <button className="discover-action" type="button" disabled>发现更多</button>
    </section>
  )
}

function Rating({ rating }) {
  return (
    <span className="rating" role="img" aria-label={`${rating} 星，满分 5 星`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg key={star} viewBox="-0.9 -0.9 17.53 16.8" aria-hidden="true" focusable="false">
          {star <= rating
            ? <path d={starPath} fill="currentColor" />
            : <path d={starPath} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />}
        </svg>
      ))}
    </span>
  )
}

function Discussion({ reviews }) {
  return (
    <section className="home-section inset-section discussion" aria-labelledby="discussion-title">
      <div className="section-heading"><h2 id="discussion-title">同学热议</h2></div>
      <div className="review-list">
        {reviews.map(({ id, author, portrait, rating, date, event, text, likes }) => (
          <article key={id} className="review-card" data-event={event.id}>
            <Portrait file={portrait} />
            <div className="review-content">
              <div className="review-byline">
                <h3>{author}</h3>
                <time dateTime={date}>{shortDate(date)}</time>
              </div>
              <Rating rating={rating} />
              <p className="review-origin">来自《{event.title}》评论区</p>
              <p className="review-text">{text}</p>
              <p className="review-likes"><HeartIcon />{formatNumber.format(likes)} 赞</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function Home({ home, studentName }) {
  return (
    <main className="home">
      <Header studentName={studentName} />
      <Schedule events={home.schedule} />
      <Popular events={home.popular} />
      <Discussion reviews={home.reviews} />
    </main>
  )
}

function App() {
  const [requestedHash, setRequestedHash] = useState(() => window.location.hash)
  const profileState = useProfileState()
  const settings = profileState.signedIn ? profileState.settings : {}
  useGlobalDisplay(settings)
  const role = profileState.signedIn ? profileState.role : "student"
  const { tab, hash } = resolveAppRoute(requestedHash, profileState)
  const page = tab.id
  const isStudentSpace = page === "space" && role === "student"
  const spaceRoute = isStudentSpace ? readSpaceRoute(hash) : null
  const isSpaceMap = spaceRoute?.section === "map"
  const [referenceDate] = useState(() => new Date())
  const [home] = useState(() => buildHome(referenceDate))
  const [discoverEvents] = useState(() => buildDiscover(referenceDate))
  const [discoverFilters, setDiscoverFilters] = useState(defaultFilters)
  const [discoverActivity, setDiscoverActivity] = useDiscoverActivity(discoverEvents)
  const spaceMessages = useSpaceMessages()
  const [noticeTime, setNoticeTime] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNoticeTime(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  const unread = profileState.signedIn && role === "student" && noticesEnabled(settings, noticeTime) ? spaceMessages.unread : 0
  const [spaceSelection, setSpaceSelection] = useState(() => ({
    day: spaceRoute?.day ?? campusDay(referenceDate), activeId: spaceRoute?.eventId ?? null,
  }))

  useEffect(() => {
    function restorePage() {
      setRequestedHash(window.location.hash)
    }
    window.addEventListener("hashchange", restorePage)
    window.addEventListener("popstate", restorePage)
    return () => {
      window.removeEventListener("hashchange", restorePage)
      window.removeEventListener("popstate", restorePage)
    }
  }, [])

  useLayoutEffect(() => {
    if (requestedHash !== hash) {
      window.history.replaceState(null, "", hash)
      setRequestedHash(hash)
    }
  }, [hash, requestedHash])

  useLayoutEffect(() => {
    if (page === "profile") return
    document.title = tab.title ?? `${tab.heading} · 交大团团`
    if (!isStudentSpace) window.scrollTo(0, 0)
  }, [isStudentSpace, page, role, tab])

  function navigate(destination, { parent = null, replace = false } = {}) {
    if (hash === destination) return
    const method = replace ? "replaceState" : "pushState"
    window.history[method](parent ? { parent } : null, "", destination)
    setRequestedHash(destination)
  }

  function selectTab({ id, href }) {
    if (id !== page || ((id === "space" || id === "profile") && hash !== href)) {
      navigate(href)
    }
  }

  let shellClass = "app-shell"
  if (!isStudentSpace) shellClass += " app-shell--white"
  if (isSpaceMap) shellClass += " app-shell--space-map"
  if (page === "assistant") shellClass += " app-shell--assistant"

  return (
    <AppSettings.Provider value={settings}>
    <div className={shellClass}>
      {settings.visualAlerts && unread > 0 && page !== "space" && (
        <p className="app-visual-notice" role="status">
          有 {unread} 条未读通知 <button type="button" onClick={() => navigate("#/space")}>打开学生空间</button>
        </p>
      )}
      {page !== "profile" && settings.profileNotices && profileState.profileUpdatedAt &&
        noticeTime.getTime() - Date.parse(profileState.profileUpdatedAt) < 60_000 &&
        noticesEnabled(settings, noticeTime) && <p className="app-visual-notice" role="status">个人资料已更新。</p>}
      {page === "discover" ? (
        <DiscoverPage
          events={discoverEvents}
          activity={discoverActivity}
          onActivityChange={setDiscoverActivity}
          filters={discoverFilters}
          onFilterChange={(next) => setDiscoverFilters((previous) => ({ ...previous, ...next }))}
        />
      ) : page === "assistant" ? (
        <AssistantPage events={discoverEvents} />
      ) : isStudentSpace ? (
        <SpacePage
          hash={hash}
          route={spaceRoute}
          navigate={navigate}
          today={campusDay(referenceDate)}
          selection={spaceSelection}
          onSelect={setSpaceSelection}
          homeSchedule={home.schedule}
          discoverEvents={discoverEvents}
          registrations={discoverActivity.registrations}
          messages={spaceMessages}
        />
      ) : page === "space" ? (
        <ManagementSpace key={role} role={role} profiles={profileState.profiles} />
      ) : page === "profile" ? (
        <ProfilePage hash={hash} navigate={navigate} state={profileState} />
      ) : role === "admin" ? (
        <AdminPage key={page} tab={tab} profiles={profileState.profiles} discoverEvents={discoverEvents} />
      ) : <Home home={home} studentName={profileState.studentName} />}
      {!isSpaceMap && (
        <BottomDock
          tabs={role === "admin" ? adminTabs : campusTabs}
          activeTab={page}
          onSelectTab={selectTab}
          spaceUnread={unread}
        />
      )}
    </div>
    </AppSettings.Provider>
  )
}

createRoot(document.getElementById("root")).render(<App />)
