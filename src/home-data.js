import dataset from "./events.json" with { type: "json" }

const placements = {
  schedule: [
    { eventId: "93203EA64DC5A841", dayOffset: 3, coverPosition: "39%" },
    { eventId: "3FBA5B0DC2C5AD42", dayOffset: 5, coverPosition: "34%" },
    {
      eventId: "FDCF264B7F19BE19",
      dayOffset: 10,
      title: "“竢实扬华薪火传，逐光掠影正青春”主题摄影大赛",
      coverPosition: "65%",
    },
  ],
  popular: [
    { eventId: "EA7290337A809C9E", dayOffset: 1, venue: "图书馆报告厅" },
    { eventId: "CE9D8196A7CD126F", dayOffset: 2 },
    { eventId: "3F3DECD8AF7B6E28", dayOffset: 4 },
    { eventId: "ACD8964BEFC4954E", dayOffset: 6, times: ["08:00:00", "10:00:00"] },
    { eventId: "5F8BA5C4BD662CE2", dayOffset: 8 },
  ],
  discussion: [
    { eventId: "0217ED5EAEAC7F0B", dayOffset: -7 },
    { eventId: "DFA5B5C9D29091ED", dayOffset: -12 },
  ],
}

const comments = [
  {
    id: "lin",
    eventId: "0217ED5EAEAC7F0B",
    dayOffset: -6,
    author: "林同学",
    portrait: "lin.png",
    rating: 5,
    likes: 286,
    text: "最喜欢集章闯关。几何题卡住时旁边同学给了个提示，解出来的那一刻太爽了。",
  },
  {
    id: "chen",
    eventId: "DFA5B5C9D29091ED",
    dayOffset: -11,
    author: "陈同学",
    portrait: "chen.png",
    rating: 5,
    likes: 241,
    text: "庞丁老师用校园采访的例子讲选题，我回去就按这个思路改了社团推文的开头。",
  },
  {
    id: "xu",
    eventId: "0217ED5EAEAC7F0B",
    dayOffset: -5,
    author: "许同学",
    portrait: "xu.jpg",
    rating: 4,
    likes: 197,
    text: "和其他学校的同学组队解题挺有意思。希望下次能多设一个兑奖点，排队有点久。",
  },
]

const events = new Map(dataset.events.map((event) => [event.id, event]))
const campusCalendar = new Intl.DateTimeFormat("en-CA", {
  timeZone: dataset.timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})
const dayInMilliseconds = 86_400_000

export function campusDay(now) {
  const parts = Object.fromEntries(
    campusCalendar.formatToParts(now).map(({ type, value }) => [type, value]),
  )
  return `${parts.year}-${parts.month}-${parts.day}`
}

function utcMidnight(day) {
  return Date.parse(`${day}T00:00:00Z`)
}

export function daysBetween(firstDay, lastDay) {
  return (utcMidnight(lastDay) - utcMidnight(firstDay)) / dayInMilliseconds
}

// Shift calendar days in UTC so the viewer's device time zone cannot change the date.
export function shiftedDay(day, offset) {
  return new Date(utcMidnight(day) + offset * dayInMilliseconds).toISOString().slice(0, 10)
}

export function remainingSeats({ registration }) {
  return Math.max(0, registration.remaining ?? registration.capacity - registration.registeredCount)
}

function placedEvent(today, { eventId, dayOffset, times, ...display }) {
  const event = events.get(eventId)
  const { startsAt, endsAt } = event.schedule
  const span = daysBetween(startsAt.slice(0, 10), endsAt.slice(0, 10))
  const [startTime, endTime] = times ?? [startsAt.slice(11, 19), endsAt.slice(11, 19)]

  return {
    ...event,
    ...display,
    schedule: {
      startsAt: `${shiftedDay(today, dayOffset)}T${startTime}+08:00`,
      endsAt: `${shiftedDay(today, dayOffset + span)}T${endTime}+08:00`,
    },
  }
}

export function projectHomeEvents(today) {
  const place = (group) => group.map((entry) => placedEvent(today, entry))
    .sort((left, right) => left.schedule.startsAt.localeCompare(right.schedule.startsAt))

  return {
    schedule: place(placements.schedule),
    popular: place(placements.popular),
    discussion: place(placements.discussion),
  }
}

export function buildHome(now = new Date()) {
  const today = campusDay(now)
  const { schedule, popular, discussion } = projectHomeEvents(today)
  const past = new Map(discussion.map((event) => [event.id, event]))

  return {
    schedule,
    popular,
    reviews: comments.map(({ eventId, dayOffset, ...comment }) => ({
      ...comment,
      date: shiftedDay(today, dayOffset),
      event: past.get(eventId),
    })),
  }
}

export function shortDate(value, includeYear = false) {
  const [year, month, day] = value.slice(0, 10).split("-")
  return `${includeYear ? `${year}年` : ""}${Number(month)}月${Number(day)}日`
}
