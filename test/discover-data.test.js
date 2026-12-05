import assert from "node:assert/strict"
import test from "node:test"
import { buildDiscover, defaultFilters, eventStatus, filterEvents, previewRecentIds } from "../src/discover-data.js"
import { buildHome, remainingSeats } from "../src/home-data.js"

const basis = new Date("2026-12-05T08:00:00Z")
const catalog = buildDiscover(basis)

test("projects the 18 discover records without diverging from homepage dates", () => {
  assert.equal(catalog.length, 18)
  assert.equal(new Set(catalog.map(({ id }) => id)).size, 18)
  assert.ok(catalog.every(({ coverImage }) => coverImage?.src && coverImage.width && coverImage.height))

  const home = buildHome(basis)
  const shared = [...home.schedule, ...home.popular, ...home.reviews.map(({ event }) => event)]
  for (const event of shared) {
    const discover = catalog.find(({ id }) => id === event.id)
    assert.deepEqual(discover.schedule, event.schedule)
    assert.equal(discover.title, event.title)
  }

  assert.deepEqual(previewRecentIds, catalog.slice(0, 5).map(({ id }) => id))
  assert.equal(catalog.filter(({ id }) => id.startsWith("discover-")).length, 8)
})

test("moves newly added activity and registration windows together at Beijing midnight", () => {
  const afterMidnight = buildDiscover(new Date("2026-12-05T16:00:00Z"))
  const campaign = afterMidnight.find(({ id }) => id === "discover-16")
  assert.deepEqual(campaign.schedule, {
    startsAt: "2026-12-16T13:20:00+08:00",
    endsAt: "2026-12-18T18:20:00+08:00",
  })
  assert.equal(campaign.registration.opensAt, "2026-12-11T13:20:00+08:00")
  assert.equal(campaign.registration.closesAt, "2026-12-15T13:20:00+08:00")
})

test("derives demo status around registration boundaries and for unknown end times", () => {
  const shared = catalog.find(({ id }) => id === "EA7290337A809C9E")
  assert.equal(eventStatus(shared, Date.parse("2026-12-05T14:29:59+08:00")), "未开始")
  assert.equal(eventStatus(shared, Date.parse("2026-12-05T14:30:00+08:00")), "报名中")
  assert.equal(eventStatus(shared, Date.parse(shared.schedule.startsAt)), "进行中")
  assert.equal(eventStatus(shared, Date.parse(shared.schedule.endsAt)), "已结束")

  const drive = catalog.find(({ id }) => id === "discover-16")
  assert.equal(eventStatus(drive, Date.parse(drive.registration.closesAt)), "报名已截止")
  const workshop = catalog.find(({ id }) => id === "discover-17")
  assert.equal(workshop.schedule.endsAt, null)
  assert.equal(eventStatus(workshop, basis.getTime()), "报名中")
  assert.equal(eventStatus(workshop, Date.parse("2026-12-10T23:00:00+08:00")), "进行中")
  assert.equal(eventStatus(workshop, Date.parse("2026-12-11T00:00:00+08:00")), "已结束")
  assert.equal(remainingSeats(catalog.find(({ id }) => id === "discover-15")), 0)
})

test("combines search, category, overlapping dates, period and status", () => {
  assert.equal(filterEvents(catalog, defaultFilters, basis.getTime()).length, 18)
  assert.equal(filterEvents(catalog, { ...defaultFilters, query: " C4-0303 " })[0].id, "CE9D8196A7CD126F")
  assert.deepEqual(filterEvents(catalog, { ...defaultFilters, status: "已结束" }, basis.getTime()).map(({ id }) => id), [
    "0217ED5EAEAC7F0B", "DFA5B5C9D29091ED",
  ])

  const filter = {
    ...defaultFilters,
    query: " 经济管理学院 ",
    category: "社会实践与志愿服务",
    date: "2026-12-16",
    period: "pm",
    status: "未开始",
  }
  assert.deepEqual(filterEvents(catalog, filter, basis.getTime()).map(({ id }) => id), ["discover-16"])
  assert.equal(filterEvents(catalog, { ...filter, period: "am" }, basis.getTime()).length, 0)
  assert.deepEqual(filterEvents(catalog, {
    ...defaultFilters, query: "考研", date: "2026-12-16", period: "am",
  }, basis.getTime()).map(({ id }) => id), ["discover-11"])
})
