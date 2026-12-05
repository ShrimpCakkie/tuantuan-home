import assert from "node:assert/strict"
import test from "node:test"
import { buildDiscover } from "../src/discover-data.js"
import { buildHome } from "../src/home-data.js"
import { buildSpaceMonth, calendarDays, eventOnDay, firstDayInMonth, isCalendarDay, shiftMonth } from "../src/space-data.js"

const today = new Date("2026-12-05T08:00:00Z")
const { schedule } = buildHome(today)
const discover = buildDiscover(today)
const campaignId = "5F8BA5C4BD662CE2"

test("builds a Monday-first calendar and handles leap months and year boundaries", () => {
  const days = calendarDays("2028-02")
  assert.equal(days.length, 35)
  assert.equal(days[0], null)
  assert.equal(days[1], "2028-02-01")
  assert.equal(days.filter(Boolean).length, 29)
  assert.equal(days[29], "2028-02-29")
  assert.equal(shiftMonth("2026-12", 1), "2027-01")
  assert.equal(shiftMonth("2027-01", -1), "2026-12")
  assert.equal(isCalendarDay("2027-02-29"), false)
  assert.equal(isCalendarDay("2028-02-29"), true)
})

test("includes recurring club events, fixed club events, and independent home presets", () => {
  const december = buildSpaceMonth("2026-12", schedule, discover, [])
  assert.equal(december.length, 8)
  assert.deepEqual(
    december.filter((event) => eventOnDay(event, "2026-12-05")).map(({ id, kind, badgeLabel }) => [id, kind, badgeLabel]),
    [["space-photo-walk", "monthly", "每月参加"], ["space-winter-band", "once", "已报名"]],
  )
  assert.deepEqual(buildSpaceMonth("2027-01", schedule, discover, []).map(({ id, schedule }) => [id, schedule.startsAt]), [
    ["space-photo-walk", "2027-01-05T14:00:00+08:00"],
    ["space-botany", "2027-01-19T09:00:00+08:00"],
  ])
})

test("adds only registered discover events and keeps one ticket for a shared preset", () => {
  const discoverOnly = "EA7290337A809C9E"
  const overlap = schedule[0].id
  const december = buildSpaceMonth("2026-12", schedule, discover, [overlap, discoverOnly, discoverOnly, "unknown"])
  assert.equal(december.length, 9)
  assert.equal(december.filter(({ id }) => id === overlap).length, 1)
  assert.deepEqual(december.find(({ id }) => id === overlap).schedule, schedule[0].schedule)
  assert.equal(december.find(({ id }) => id === discoverOnly).schedule.startsAt.slice(0, 10), "2026-12-06")

  const afterCancellation = buildSpaceMonth("2026-12", schedule, discover, [])
  assert.ok(afterCancellation.some(({ id }) => id === overlap))
  assert.ok(!afterCancellation.some(({ id }) => id === discoverOnly))
})

test("marks all covered campus dates, counts a long activity once per month, and treats unknown ends as same-day", () => {
  for (const month of ["2026-12", "2027-01", "2027-02", "2027-03"]) {
    const monthEvents = buildSpaceMonth(month, schedule, discover, [campaignId])
    assert.equal(monthEvents.filter(({ id }) => id === campaignId).length, 1)
  }
  assert.ok(!buildSpaceMonth("2027-04", schedule, discover, [campaignId]).some(({ id }) => id === campaignId))
  const campaign = discover.find(({ id }) => id === campaignId)
  assert.equal(firstDayInMonth(campaign, "2026-12"), "2026-12-13")
  assert.equal(firstDayInMonth(campaign, "2027-01"), "2027-01-01")
  assert.equal(eventOnDay(campaign, "2026-12-12"), false)
  assert.equal(eventOnDay(campaign, "2026-12-13"), true)
  assert.equal(eventOnDay(campaign, "2027-02-28"), true)
  assert.equal(eventOnDay(campaign, "2027-03-12"), true)
  assert.equal(eventOnDay(campaign, "2027-03-13"), false)
  const noEnd = discover.find(({ id }) => id === "discover-17")
  assert.equal(noEnd.schedule.endsAt, null)
  assert.equal(eventOnDay(noEnd, "2026-12-10"), true)
  assert.equal(eventOnDay(noEnd, "2026-12-11"), false)
})
