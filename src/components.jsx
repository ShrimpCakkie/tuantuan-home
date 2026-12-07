import { shortDate } from "./home-data.js"
import { formatClock, useAppSettings } from "./app-settings.js"

const heartOutline = "M11.01 18.64C15.86 15.31 18.4 12.29 19.44 9.76C21.4 5.01 18.06 2 14.78 2C13.38 2 11.98 2.55 11.01 3.75C10.04 2.55 8.65 2 7.24 2C3.96 2 .63 5.01 2.58 9.76C3.62 12.29 6.17 15.31 11.01 18.64ZM11.01 20.64C10.62 20.64 10.22 20.52 9.88 20.29C5.14 17.04 2.06 13.75 .73 10.53C-.37 7.84 -.22 5.23 1.15 3.18C2.46 1.22 4.8 0 7.24 0C8.61 0 9.92 .39 11.01 1.09C12.11 .39 13.41 0 14.78 0C17.22 0 19.56 1.22 20.87 3.18C22.25 5.23 22.39 7.84 21.29 10.53C19.96 13.75 16.88 17.04 12.14 20.29C11.8 20.52 11.41 20.64 11.01 20.64Z"

export function assetUrl(path) {
  if (path?.startsWith("data:")) return path
  if (globalThis.__TUANTUAN_ASSETS__?.[path]) return globalThis.__TUANTUAN_ASSETS__[path]
  return `${import.meta.env.BASE_URL}assets/${path}`
}

export function Portrait({ file, isHeader = false }) {
  return (
    <span className={isHeader ? "portrait portrait--header" : "portrait"}>
      <img
        src={assetUrl(`portraits/${file}`)}
        alt=""
        loading={isHeader ? "eager" : "lazy"}
        decoding="async"
      />
    </span>
  )
}

export function HeartIcon() {
  return (
    <svg viewBox="0 0 22.02 20.64" aria-hidden="true" focusable="false">
      <path d={heartOutline} fill="currentColor" fillRule="evenodd" />
    </svg>
  )
}

export function EventTime({ schedule, showDate = false }) {
  const { timeFormat } = useAppSettings()
  const { startsAt, endsAt } = schedule
  const startDay = startsAt.slice(0, 10)
  const startClock = formatClock(startsAt.slice(11, 16), timeFormat)

  if (!endsAt) {
    return (
      <time className="clock-range" dateTime={startsAt}>
        {showDate && `${shortDate(startDay)} · `}{startClock} 开始
      </time>
    )
  }

  const endDay = endsAt.slice(0, 10)
  const endClock = formatClock(endsAt.slice(11, 16), timeFormat)

  if (startDay !== endDay) {
    const acrossYears = startDay.slice(0, 4) !== endDay.slice(0, 4)
    return (
      <>
        <time className="clock-range" dateTime={startsAt}>
          {shortDate(startDay, acrossYears)} {startClock}
        </time>
        {" 至 "}
        <time className="clock-range" dateTime={endsAt}>
          {shortDate(endDay, acrossYears)} {endClock}
        </time>
      </>
    )
  }

  return (
    <>
      {showDate && <><time dateTime={startDay}>{shortDate(startDay)}</time>{" · "}</>}
      <span className="clock-range">
        <time dateTime={startsAt}>{startClock}</time>–<time dateTime={endsAt}>{endClock}</time>
      </span>
    </>
  )
}
