import dataset from "./events.json" with { type: "json" }
import { campusDay, daysBetween, projectHomeEvents, shiftedDay } from "./home-data.js"

const prototypeDay = "2026-12-05"

export const categories = [
  "思想政治与道德素养",
  "心理素质与身体素质",
  "学术科技与创新创业",
  "艺术体验与审美修养",
  "文化沟通与交往能力",
  "社会工作与领导能力",
  "社会实践与志愿服务",
]
export const statuses = ["未开始", "报名中", "报名已截止", "进行中", "已结束"]
export const defaultFilters = { query: "", category: "", date: "", period: "any", status: "" }
export const previewRecentIds = dataset.events.slice(0, 5).map(({ id }) => id)

function shiftTime(timestamp, offset) {
  if (!timestamp) return null
  return shiftedDay(timestamp.slice(0, 10), offset) + timestamp.slice(10)
}

export function buildDiscover(now = new Date()) {
  const today = campusDay(now)
  const offset = daysBetween(prototypeDay, today)
  const home = projectHomeEvents(today)
  const homeEvents = new Map(Object.values(home).flat().map((event) => [event.id, event]))

  return dataset.events.map((source) => {
    const shared = homeEvents.get(source.id)
    if (shared) {
      const { startsAt } = shared.schedule
      return {
        ...shared,
        registration: {
          ...shared.registration,
          opensAt: shiftTime(startsAt, -1),
          closesAt: startsAt,
        },
      }
    }

    return {
      ...source,
      schedule: {
        startsAt: shiftTime(source.schedule.startsAt, offset),
        endsAt: shiftTime(source.schedule.endsAt, offset),
      },
      registration: {
        ...source.registration,
        opensAt: shiftTime(source.registration.opensAt, offset),
        closesAt: shiftTime(source.registration.closesAt, offset),
      },
    }
  })
}

export function eventStatus(event, now = Date.now()) {
  const { startsAt, endsAt } = event.schedule
  const start = Date.parse(startsAt)
  const nextDay = shiftedDay(startsAt.slice(0, 10), 1)
  // An event with an unpublished end time counts as ongoing through its campus date.
  const end = Date.parse(endsAt ?? `${nextDay}T00:00:00+08:00`)
  if (now >= end) return "已结束"
  if (now >= start) return "进行中"

  const { opensAt, closesAt, openAtCapture } = event.registration
  if (closesAt && now >= Date.parse(closesAt)) return "报名已截止"
  const isOpen = opensAt ? now >= Date.parse(opensAt) : openAtCapture
  return isOpen ? "报名中" : "未开始"
}

export function filterEvents(events, { query, category, date, period, status }, now = Date.now()) {
  const term = query.trim().toLocaleLowerCase("zh-CN")
  return events.filter((event) => {
    if (category && event.category !== category) return false
    if (status && eventStatus(event, now) !== status) return false

    const { startsAt, endsAt } = event.schedule
    if (date && (date < startsAt.slice(0, 10) || date > (endsAt ?? startsAt).slice(0, 10))) {
      return false
    }

    const hour = Number(startsAt.slice(11, 13))
    if (period !== "any" && period !== (hour < 12 ? "am" : "pm")) return false

    return !term || [event.title, event.category, event.department, event.venue]
      .some((value) => value.toLocaleLowerCase("zh-CN").includes(term))
  })
}
