import { Clock, Heart, MapPin } from "lucide-react"
import { assetUrl, EventTime, HeartIcon } from "./components.jsx"
import { remainingSeats } from "./home-data.js"

const number = new Intl.NumberFormat("zh-CN")

export function seatLabel(remaining) {
  return remaining === 0 ? "已满" : `剩余 ${number.format(remaining)} 席`
}

export function EventTags({ event }) {
  return (
    <div className="event-tags">
      <span>{event.creditHours} 学时</span>
      <span>{event.category}</span>
    </div>
  )
}

export function FavoriteButton({ title, saved, onToggle, className }) {
  return (
    <button
      type="button"
      className={`event-favorite ${className}`}
      aria-label={`${saved ? "取消收藏" : "收藏"}${title}`}
      aria-pressed={saved}
      onClick={onToggle}
    >
      {saved ? <Heart size={16} fill="currentColor" aria-hidden="true" /> : <HeartIcon />}
    </button>
  )
}

export function EventCard({ event, remaining = remainingSeats(event), saved, status, registered, onOpen, onToggleFavorite, preview = false, coverFallback }) {
  const { id, title, schedule, venue, department, coverImage } = event

  return (
    <article className={onOpen ? "popular-card discover-event-card" : "popular-card"} data-event={id}>
      <div className="popular-poster">
        {coverImage ? (
          <img
            src={assetUrl(coverImage.src)}
            width={coverImage.width}
            height={coverImage.height}
            alt={coverImage.alt}
            loading="lazy"
            decoding="async"
          />
        ) : coverFallback}
        {!preview && (onToggleFavorite ? (
          <FavoriteButton className="popular-heart" title={title} saved={saved} onToggle={onToggleFavorite} />
        ) : (
          <span className="popular-heart" aria-hidden="true"><HeartIcon /></span>
        ))}
      </div>
      <div className="popular-info">
        <EventTags event={event} />
        <h3 className="event-title">
          {onOpen ? (
            <button
              className="event-card-open"
              type="button"
              aria-label={`查看活动详情：${title}`}
              onClick={(click) => onOpen(id, click.currentTarget)}
            >
              {title}
            </button>
          ) : title}
        </h3>
        <div className="popular-meta">
          <p className="popular-meta-row">
            <Clock size={14} strokeWidth={1.8} aria-hidden="true" />
            <span>{schedule.startsAt ? <EventTime schedule={schedule} showDate /> : "日期待填写"}</span>
          </p>
          <p className="popular-meta-row">
            <MapPin size={14} strokeWidth={1.8} aria-hidden="true" />
            <span>{venue}</span>
          </p>
        </div>
        <div className="popular-footer">
          <div className="popular-footer-attribution">
            {status && (
              <div className="discover-card-status">
                <span>{status}</span>
                {registered && <span className="discover-registration-badge">已报名</span>}
              </div>
            )}
            <span>{department}</span>
          </div>
          {!preview && <strong className="remaining-seats">{seatLabel(remaining)}</strong>}
        </div>
      </div>
    </article>
  )
}
