import { ArrowLeft, ChevronLeft, ChevronRight, Clock, MapPin, Send } from "lucide-react"
import { useLayoutEffect, useMemo, useRef, useState } from "react"
import { assetUrl, EventTime, Portrait } from "./components.jsx"
import { managementNotices } from "./management-data.js"
import { shortDate } from "./home-data.js"
import { formatClock, useAppSettings } from "./app-settings.js"
import { TicketRail } from "./schedule.jsx"
import {
  buildSpaceMonth, calendarDays, eventOnDay, firstDayInMonth, isCalendarDay, photographyContact,
  photographyGreeting, shiftMonth, spaceClubs, spaceNotices, spaceOccurrence, spaceProgram,
} from "./space-data.js"
import { MapPreview, SpaceMap } from "./space-map.jsx"
import "./space.css"

const overviewPath = "#/space"
const weekdays = ["一", "二", "三", "四", "五", "六", "日"]

function SpaceClock({ value }) {
  return formatClock(value, useAppSettings().timeFormat)
}

export function readSpaceRoute(hash) {
  const [path, query] = hash.split("?")
  const [, , section, id] = path.split("/")
  const params = new URLSearchParams(query)
  const day = params.get("day")
  return {
    section,
    day: isCalendarDay(day) ? day : null,
    eventId: section === "events" ? id : null,
    clubId: section === "clubs" ? id : null,
    noticeId: params.get("notice"),
  }
}

function SectionAction({ children, onClick }) {
  return (
    <button className="space-section-action" type="button" onClick={onClick}>
      {children}<ChevronRight size={17} aria-hidden="true" />
    </button>
  )
}

function SpaceToolbar({ title, onBack }) {
  return (
    <header className="space-toolbar">
      <button className="space-icon-button" type="button" aria-label="返回" onClick={onBack}>
        <ArrowLeft size={21} aria-hidden="true" />
      </button>
      <h1 tabIndex={-1}>{title}</h1>
    </header>
  )
}

function MessageList({ thread, all = false, onChat, onNotice }) {
  const last = thread.messages.at(-1)
  const contact = {
    id: "contact",
    title: photographyContact,
    preview: `${last.mine ? "我：" : ""}${last.text}`,
    clubId: "photography",
    at: last.at ?? photographyGreeting.at,
  }
  const ordered = [contact, ...spaceNotices].sort((left, right) => right.at - left.at)
  return (
    <div className="space-rows space-message-list">
      {(all ? ordered : ordered.slice(0, 2)).map((entry) => {
        const club = spaceClubs.find(({ id }) => id === entry.clubId)
        const isContact = entry.id === "contact"
        const unread = !isContact && !thread.read.includes(entry.id)
        return (
          <button className="space-row" type="button" key={entry.id} onClick={isContact ? onChat : () => onNotice(entry)}>
            <Portrait file={club.portrait} />
            <span className="space-row-copy">
              {isContact ? (
                <>
                  <strong>{entry.title}</strong>
                  <span className="space-message-preview">{entry.preview}</span>
                </>
              ) : (
                <span className="space-notice-text">
                  {club.name} · {entry.title}
                  {unread && <span className="space-message-dot"><span className="space-sr">未读</span></span>}
                </span>
              )}
            </span>
            <ChevronRight className="space-row-arrow" size={18} aria-hidden="true" />
          </button>
        )
      })}
    </div>
  )
}

function ContactChat({ thread }) {
  const [draft, setDraft] = useState("")
  const history = useRef(null)

  useLayoutEffect(() => {
    history.current.scrollTop = history.current.scrollHeight
  }, [thread.messages])

  function submit(event) {
    event.preventDefault()
    if (!draft.trim()) return
    thread.send(draft)
    setDraft("")
  }

  return (
    <div className="space-chat">
      <p className="space-chat-note">本地演示聊天</p>
      <div className="space-chat-history" ref={history} role="log" aria-label="聊天记录" tabIndex={0}>
        {thread.messages.map(({ mine, text }, index) => (
          <div className={mine ? "space-chat-line mine" : "space-chat-line"} key={index}>
            {!mine && <Portrait file="zhou.jpg" />}
            <p>{text}</p>
          </div>
        ))}
      </div>
      <form className="space-chat-form" onSubmit={submit}>
        <input
          aria-label="消息内容"
          placeholder="输入消息…"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button className="space-primary" type="submit" disabled={!draft.trim()}>
          <Send size={16} aria-hidden="true" />发送
        </button>
      </form>
    </div>
  )
}

function Calendar({ day, today, events, onDayChange }) {
  const { weekStart } = useAppSettings()
  const columns = weekStart === "sunday" ? ["日", ...weekdays.slice(0, 6)] : weekdays
  const month = day.slice(0, 7)
  const yearMonth = `${month.slice(0, 4)} 年 ${Number(month.slice(5))} 月`

  return (
    <div className="space-calendar">
      <div className="space-calendar-legend">
        <span><i className="space-calendar-dot monthly" />每月例行</span>
        <span><i className="space-calendar-dot once" />单次报名</span>
      </div>
      <div className="space-calendar-month">
        <button className="space-icon-button" type="button" aria-label="上个月" onClick={() => onDayChange(`${shiftMonth(month, -1)}-01`)}>
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <strong aria-live="polite">{yearMonth}</strong>
        <button className="space-icon-button" type="button" aria-label="下个月" onClick={() => onDayChange(`${shiftMonth(month, 1)}-01`)}>
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="space-calendar-grid" role="group" aria-label={`${yearMonth}日历`}>
        {columns.map((label) => <span className="space-weekday" key={label} aria-hidden="true">{label}</span>)}
        {calendarDays(month, weekStart).map((date, index) => {
          if (!date) return <span key={index} aria-hidden="true" />
          const activities = events.filter((event) => eventOnDay(event, date))
          const monthly = activities.some(({ kind }) => kind === "monthly")
          const once = activities.some(({ kind }) => kind === "once")
          return (
            <button
              className="space-calendar-day"
              type="button"
              key={date}
              data-kind={monthly ? "monthly" : once ? "once" : undefined}
              aria-current={date === today ? "date" : undefined}
              aria-pressed={date === day}
              aria-label={`${shortDate(date)}，${activities.length ? `${activities.length} 场活动` : "无活动"}`}
              onClick={() => onDayChange(date)}
            >
              {Number(date.slice(-2))}
              <span className="space-day-markers" aria-hidden="true">
                {monthly && <span className="space-calendar-dot monthly" />}
                {once && <span className="space-calendar-dot once" />}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function ClubCards({ directory = false, onOpen }) {
  return (
    <div className={directory ? "space-rows" : "space-club-cards"}>
      {spaceClubs.map((club) => (
        <button className={directory ? "space-row" : "space-club-card"} type="button" key={club.id} onClick={() => onOpen(club.id)}>
          <Portrait file={club.portrait} />
          <span className="space-row-copy">
            <strong>{club.name}</strong>
            <span>{directory ? club.summary : club.role}</span>
          </span>
          {directory && <ChevronRight className="space-row-arrow" size={18} aria-hidden="true" />}
        </button>
      ))}
    </div>
  )
}

function ClubDetail({ club }) {
  const { id, name, portrait, role, summary } = club
  return (
    <div className="space-info-card">
      <div className="space-club-identity">
        <Portrait file={portrait} isHeader />
        <div><h2>{name}</h2><span className="space-pill">{role}</span></div>
      </div>
      <section>
        <h3>社团简介</h3>
        <p>{summary}</p>
      </section>
      <section>
        <h3>我参加的活动</h3>
        <ul className="space-club-agenda">
          {spaceProgram.filter(({ clubId }) => clubId === id).map((event) => (
            <li key={event.id}>
              <strong>{event.title}</strong>
              <p>{event.date ? shortDate(event.date, true) : `每月 ${event.dayOfMonth} 日`} · <SpaceClock value={event.start} />–<SpaceClock value={event.end} /></p>
              <p>{event.venue}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function ActivityDetail({ event, notice }) {
  if (!event) return <p className="space-empty">这场活动已不在我的日程中</p>
  const {
    title, department, schedule, coverImage, coverPosition = "50%", venue, summary, description, preparation, creditNotes,
    kind, badgeLabel = "已报名",
  } = event
  const start = schedule.startsAt.slice(0, 10)
  const end = schedule.endsAt?.slice(0, 10)
  const sameDay = !end || end === start

  return (
    <article className="space-info-card space-event-detail">
      <img
        className="space-event-cover"
        src={assetUrl(coverImage.src)}
        width={coverImage.width}
        height={coverImage.height}
        alt={coverImage.alt}
        style={{ objectPosition: `center ${coverPosition}` }}
      />
      <div className="space-detail-tags">
        <span className="space-pill">{badgeLabel}</span>
        {kind === "monthly" && <span className="space-pill">每月例行</span>}
        {notice && <span className="space-pill">{notice.title}</span>}
      </div>
      <h2>{title}</h2>
      <p className="space-event-organizer">{department}</p>
      <dl className="space-detail-facts">
        <div>
          <dt><Clock size={16} aria-hidden="true" />活动时间</dt>
          <dd>
            {sameDay && <><time dateTime={start}>{shortDate(start, true)}</time>{" · "}</>}
            <EventTime schedule={schedule} />
          </dd>
        </div>
        <div><dt><MapPin size={16} aria-hidden="true" />活动地点</dt><dd>{venue}</dd></div>
      </dl>
      <section>
        <h3>活动内容</h3>
        {summary && <p>{summary}</p>}
        {description && description !== summary && <p>{description}</p>}
      </section>
      {preparation && <section><h3>参加须知</h3><p>{preparation}</p></section>}
      {creditNotes && <section><h3>学时说明</h3><p>{creditNotes}</p></section>}
    </article>
  )
}

export function SpacePage({ hash, route, navigate, today, selection, onSelect, homeSchedule, discoverEvents, registrations, messages, workflows, accountId }) {
  const { day, activeId } = selection
  const month = day.slice(0, 7)
  const monthlyEvents = useMemo(
    () => buildSpaceMonth(month, homeSchedule, discoverEvents, registrations),
    [month, homeSchedule, discoverEvents, registrations],
  )
  const todaysEvents = monthlyEvents.filter((event) => eventOnDay(event, day))
  const currentEvent = todaysEvents.find(({ id }) => id === activeId) ?? todaysEvents[0]
  const activePath = useRef(null)
  const positions = useRef(new Map())
  const content = useRef(null)
  const routeDay = route.day ?? day
  const routeMonth = routeDay.slice(0, 7)

  useLayoutEffect(() => {
    const isFirstRoute = activePath.current === null
    activePath.current = hash
    window.scrollTo(0, positions.current.get(hash) ?? 0)
    if (!isFirstRoute || hash !== overviewPath) {
      content.current.querySelector("h1")?.focus({ preventScroll: true })
    }
  }, [hash])

  function open(path) {
    positions.current.set(hash, window.scrollY)
    positions.current.delete(path)
    navigate(path, { parent: hash })
  }

  function goBack(fallback = overviewPath) {
    const parent = window.history.state?.parent ?? window.history.state?.spaceParent
    if (parent === overviewPath || parent?.startsWith(`${overviewPath}/`)) window.history.back()
    else navigate(fallback, { replace: true })
  }

  function selectTicket(event) {
    const activeDay = eventOnDay(event, day) ? day : firstDayInMonth(event, month)
    onSelect({ day: activeDay, activeId: event.id })
    return activeDay
  }

  function openTicket(event) {
    const activeDay = selectTicket(event)
    open(`${overviewPath}/events/${event.id}?day=${activeDay}`)
  }

  function openNotice(notice) {
    messages.markRead(notice.id)
    open(`${overviewPath}/events/${notice.eventId}?day=${notice.day}&notice=${notice.id}`)
  }

  const openChat = () => open(`${overviewPath}/chat`)
  const openClub = (id) => open(`${overviewPath}/clubs/${id}`)
  const messageList = { thread: messages, onChat: openChat, onNotice: openNotice }
  const studentNotices = managementNotices("student", workflows.messages)
  const studentCredits = workflows.credits.filter(({ status, roster }) => status === "已确认" &&
    roster.some((entry) => entry.accountId === accountId))
  const studentFeedback = workflows.siteFeedback.filter((record) => record.accountId === accountId)
  let view
  let title
  let backFallback = overviewPath

  if (route.section === "messages") {
    title = "全部消息"
    view = <MessageList {...messageList} all />
  } else if (route.section === "chat") {
    title = photographyContact
    backFallback = `${overviewPath}/messages`
    view = <ContactChat thread={messages} />
  } else if (route.section === "clubs") {
    const club = spaceClubs.find(({ id }) => id === route.clubId)
    title = club ? "社团详情" : "我的社团"
    if (club) backFallback = `${overviewPath}/clubs`
    view = club ? <ClubDetail club={club} /> : <ClubCards directory onOpen={openClub} />
  } else if (route.section === "map" || route.section === "events") {
    const routeEvents = routeMonth === month ? monthlyEvents : buildSpaceMonth(routeMonth, homeSchedule, discoverEvents, registrations)
    if (route.section === "map") {
      const mapEvents = routeEvents.filter((event) => eventOnDay(event, routeDay))
      return (
        <main ref={content} className="space-page space-map-screen" aria-labelledby="space-map-title">
          <SpaceMap key={routeDay} day={routeDay} events={mapEvents} initialEventId={currentEvent?.id} onBack={() => goBack()} />
        </main>
      )
    }
    title = "活动详情"
    const notice = spaceNotices.find(({ id, eventId }) => String(id) === route.noticeId && eventId === route.eventId)
    const template = notice && spaceProgram.find(({ id }) => id === notice.eventId)
    const event = template ? spaceOccurrence(template, notice.day.slice(0, 7)) : routeEvents.find(({ id }) => id === route.eventId)
    view = <ActivityDetail event={event} notice={notice} />
  }

  if (title) {
    return (
      <main ref={content} className="home space-page space-detail inset-section">
        <SpaceToolbar title={title} onBack={() => goBack(backFallback)} />
        {view}
      </main>
    )
  }

  return (
    <main ref={content} className="home space-page space-overview">
      <section className="inset-section" aria-labelledby="space-messages-title">
        <div className="section-heading">
          <div className="space-heading-title">
            <h1 id="space-messages-title" tabIndex={-1}>我的消息</h1>
            {messages.unread > 0 && <span className="space-unread">{messages.unread} 条未读</span>}
          </div>
          <SectionAction onClick={() => open(`${overviewPath}/messages`)}>全部消息</SectionAction>
        </div>
        <MessageList {...messageList} />
      </section>

      <section className="home-section inset-section management-section" aria-label="通知与学时">
        <details className="management-disclosure">
          <summary>通知（{studentNotices.length}）</summary>
          {studentNotices.map((notice) => (
            <details key={notice.id} className="management-disclosure">
              <summary>{notice.title}</summary>
              <p>{notice.body}</p>
            </details>
          ))}
          {!studentNotices.length && <p>暂无通知</p>}
        </details>
        <details className="management-disclosure">
          <summary>我的学时（{studentCredits.length}）</summary>
          {studentCredits.map(({ activityId, roster }) => (
            <p key={activityId}>{workflows.activities.find(({ id }) => id === activityId)?.title} · 已认定 {roster.find((entry) => entry.accountId === accountId).hours} 学时</p>
          ))}
          {!studentCredits.length && <p>暂无已确认学时</p>}
        </details>
        {!!studentFeedback.length && (
          <details className="management-disclosure">
            <summary>我的网站反馈（{studentFeedback.length}）</summary>
            {studentFeedback.map((record) => <p key={record.id}>{record.title} · {record.status}{record.decision && ` · ${record.decision}`}</p>)}
          </details>
        )}
      </section>

      <section className="home-section inset-section" aria-labelledby="space-activities-title">
        <div className="section-heading">
          <h2 id="space-activities-title">我的活动</h2>
          <span className="space-month-count">本月 {monthlyEvents.length} 场</span>
        </div>
        <Calendar day={day} today={today} events={monthlyEvents} onDayChange={(date) => onSelect({ day: date, activeId: null })} />
        <h3 className="space-day-heading" aria-live="polite">{shortDate(day)} · 当日活动</h3>
        {currentEvent ? (
          <div className="space-vouchers">
            <TicketRail
              events={monthlyEvents}
              activeEventId={currentEvent.id}
              onActiveEventChange={selectTicket}
              onOpen={openTicket}
              loop
              ariaLabel="本月活动票券，使用左右方向键浏览，回车查看详情"
            />
          </div>
        ) : <p className="space-empty">当天暂无活动</p>}
        <MapPreview events={todaysEvents} onOpen={() => open(`${overviewPath}/map?day=${day}`)} />
      </section>

      <section className="home-section inset-section" aria-labelledby="space-clubs-title">
        <div className="section-heading">
          <h2 id="space-clubs-title">我的社团</h2>
          <SectionAction onClick={() => open(`${overviewPath}/clubs`)}>查看全部</SectionAction>
        </div>
        <ClubCards onOpen={openClub} />
      </section>
    </main>
  )
}
