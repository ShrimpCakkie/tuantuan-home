import { shiftedDay } from "./home-data.js"

export const spaceClubs = [
  {
    id: "photography",
    name: "光影摄影社",
    role: "宣传委员",
    portrait: "zhou.jpg",
    summary: "一起用镜头记录校园。每月的摄影漫步从图书馆南门出发，手机和相机都可以参加。",
  },
  {
    id: "music",
    name: "校园音乐社",
    role: "社员",
    portrait: "space-music.png",
    summary: "以不插电演出为主的校园音乐社，成员在学生活动中心分享曲目、交流演奏心得。",
  },
  {
    id: "eco",
    name: "青禾环保社",
    role: "活动志愿者",
    portrait: "space-eco.png",
    summary: "通过植物观察和生态讲座认识校园里的自然环境，一起记录四季的变化。",
  },
]

export const spacePlaces = {
  "图书馆南门": [90, 118],
  "学生活动中心": [237, 82],
  "校园植物园": [76, 52],
  "博学楼 203": [240, 159],
}

const musicNotes = {
  summary: "校园乐手以人声和原声乐器演奏，演出后安排曲目分享与交流。",
  preparation: "请提前十分钟到场，演出期间将手机调至静音。",
}

export const spaceProgram = [
  {
    id: "space-photo-walk",
    clubId: "photography",
    dayOfMonth: 5,
    title: "校园摄影漫步",
    poster: "photography",
    start: "14:00",
    end: "16:00",
    venue: "图书馆南门",
    summary: "沿校园步道练习取景和构图，拍摄建筑与人物，结束前一起交流作品。",
    preparation: "携带手机或相机，提前充好电，在图书馆南门集合。",
  },
  {
    id: "space-acoustic",
    clubId: "music",
    date: "2026-12-12",
    title: "周末不插电音乐会",
    poster: "music",
    start: "18:30",
    end: "20:00",
    venue: "学生活动中心",
    ...musicNotes,
  },
  {
    id: "space-winter-band",
    clubId: "music",
    date: "2026-12-05",
    title: "冬季乐队交流会",
    poster: "music",
    start: "18:00",
    end: "19:00",
    venue: "学生活动中心",
    ...musicNotes,
  },
  {
    id: "space-botany",
    clubId: "eco",
    dayOfMonth: 19,
    title: "校园植物观察",
    poster: "botany",
    start: "09:00",
    end: "11:00",
    venue: "校园植物园",
    summary: "跟随社员沿植物园步道辨认校园植物，观察叶形与季节变化，并记录发现。",
    preparation: "穿适合步行的鞋，可带笔记本或手机记录，请保留枝叶原貌。",
  },
  {
    id: "space-winter-ecology",
    clubId: "eco",
    date: "2026-12-26",
    title: "冬日生态讲座",
    poster: "winter",
    start: "10:00",
    end: "12:00",
    venue: "博学楼 203",
    summary: "从校园里的鸟类和树木出发，了解生物如何适应冬季，讲座后有现场问答。",
    preparation: "请到博学楼 203 签到，可提前准备想交流的生态问题。",
  },
]

export const spaceNotices = [
  { id: 0, title: "活动报名成功", clubId: "photography", eventId: "space-photo-walk", day: "2026-12-05", at: Date.parse("2026-12-05T09:00:00+08:00") },
  { id: 1, title: "本周活动提醒", clubId: "music", eventId: "space-acoustic", day: "2026-12-12", at: Date.parse("2026-12-05T08:00:00+08:00") },
]

export const photographyContact = "小林 · 摄影社联系人"
export const photographyGreeting = {
  mine: false,
  text: "你好！想了解摄影漫步的集合地点或者器材要求，都可以在这里问我。",
  at: Date.parse("2026-12-05T10:00:00+08:00"),
}

export function photographyReply(text) {
  if (/器材|相机|手机|准备|携带/.test(text)) return "手机或相机都可以，出发前记得充好电。"
  if (/地点|集合|哪里|时间|几点/.test(text)) return "每月 5 日下午两点在图书馆南门集合，活动持续到四点。"
  return null
}

export function isCalendarDay(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function shiftMonth(month, offset) {
  const first = new Date(`${month}-01T00:00:00Z`)
  first.setUTCMonth(first.getUTCMonth() + offset)
  return first.toISOString().slice(0, 7)
}

export function calendarDays(month, weekStart = "monday") {
  const first = `${month}-01`
  const last = shiftedDay(`${shiftMonth(month, 1)}-01`, -1)
  const count = Number(last.slice(-2))
  const leading = (new Date(`${first}T00:00:00Z`).getUTCDay() + (weekStart === "sunday" ? 0 : 6)) % 7
  const slots = Math.ceil((leading + count) / 7) * 7
  return Array.from({ length: slots }, (_, index) => {
    const day = index - leading + 1
    return day >= 1 && day <= count ? `${month}-${String(day).padStart(2, "0")}` : null
  })
}

export function spaceOccurrence(template, month) {
  const day = template.date ?? `${month}-${String(template.dayOfMonth).padStart(2, "0")}`
  const recurring = Boolean(template.dayOfMonth)
  const club = spaceClubs.find(({ id }) => id === template.clubId)
  return {
    ...template,
    department: club.name,
    kind: recurring ? "monthly" : "once",
    badgeLabel: recurring ? "每月参加" : "已报名",
    schedule: {
      startsAt: `${day}T${template.start}:00+08:00`,
      endsAt: `${day}T${template.end}:00+08:00`,
    },
    coverImage: {
      src: `space/club-${template.poster}.webp`,
      width: 800,
      height: 200,
      alt: `${template.title}海报`,
    },
  }
}

function eventDays(event) {
  const { startsAt, endsAt } = event.schedule
  return [startsAt.slice(0, 10), (endsAt ?? startsAt).slice(0, 10)]
}

export function eventOnDay(event, day) {
  const [start, end] = eventDays(event)
  return start <= day && day <= end
}

export function firstDayInMonth(event, month) {
  const first = `${month}-01`
  const [start] = eventDays(event)
  return start < first ? first : start
}

export function buildSpaceMonth(month, homeSchedule, discoverEvents, registrations) {
  const start = `${month}-01`
  const nextMonth = `${shiftMonth(month, 1)}-01`
  const registered = new Set(registrations)
  const catalog = new Map()

  for (const event of [...homeSchedule, ...discoverEvents.filter(({ id }) => registered.has(id))]) {
    if (!catalog.has(event.id)) catalog.set(event.id, { ...event, kind: "once" })
  }
  for (const template of spaceProgram) {
    const event = spaceOccurrence(template, month)
    catalog.set(event.id, event)
  }

  return [...catalog.values()].filter((event) => {
    const [startsOn, endsOn] = eventDays(event)
    return startsOn < nextMonth && startsOn <= endsOn && endsOn >= start
  }).sort((left, right) => left.schedule.startsAt.localeCompare(right.schedule.startsAt))
}
