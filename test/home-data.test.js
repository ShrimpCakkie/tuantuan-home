import assert from "node:assert/strict"
import test from "node:test"
import { buildHome, shortDate } from "../src/home-data.js"

const basis = new Date("2026-12-05T02:00:00Z")
const startsOn = (event) => event.schedule.startsAt.slice(0, 10)

test("assigns each source activity to exactly one home section", () => {
  const { schedule, popular, reviews } = buildHome(basis)
  assert.deepEqual(schedule.map(startsOn), ["2026-12-08", "2026-12-10", "2026-12-15"])
  assert.deepEqual(popular.map(startsOn), [
    "2026-12-06", "2026-12-07", "2026-12-09", "2026-12-11", "2026-12-13",
  ])
  const sections = [
    new Set(schedule.map((event) => event.id)),
    new Set(popular.map((event) => event.id)),
    new Set(reviews.map((review) => review.event.id)),
  ]
  assert.deepEqual(sections.map((group) => group.size), [3, 5, 2])
  assert.equal(new Set(sections.flatMap((group) => [...group])).size, 10)
  assert.deepEqual(reviews.map((review) => review.date), ["2026-11-29", "2026-11-24", "2026-11-30"])
  assert.deepEqual(reviews.map((review) => [review.rating, review.likes]), [[5, 286], [5, 241], [4, 197]])

  for (const review of reviews) {
    assert.ok(new Date(`${review.date}T00:00:00+08:00`) > new Date(review.event.schedule.endsAt))
    assert.ok(new Date(`${review.date}T23:59:59+08:00`) < basis)
  }
})

test("retains source time and multi-day span and applies the configured morning override", () => {
  const { schedule, popular } = buildHome(basis)
  assert.deepEqual(schedule[0].schedule, {
    startsAt: "2026-12-08T14:00:00+08:00",
    endsAt: "2026-12-08T16:00:00+08:00",
  })
  assert.deepEqual(popular[3].schedule, {
    startsAt: "2026-12-11T08:00:00+08:00",
    endsAt: "2026-12-11T10:00:00+08:00",
  })
  const campaign = popular[4].schedule
  assert.equal(campaign.startsAt, "2026-12-13T15:01:00+08:00")
  assert.equal(campaign.endsAt, "2027-03-12T15:01:00+08:00")
  assert.equal(shortDate(campaign.endsAt, true), "2027年3月12日")
  assert.deepEqual(popular.map(({ registration }) => registration.capacity - registration.registeredCount), [
    319, 132, 600, 27, 2458,
  ])
})

test("advances the demo at Beijing midnight across the calendar year", () => {
  const newYearEve = buildHome(new Date("2026-12-31T15:59:59Z"))
  const newYearsDay = buildHome(new Date("2026-12-31T16:00:00Z"))
  assert.equal(startsOn(newYearEve.schedule[0]), "2027-01-03")
  assert.equal(startsOn(newYearsDay.schedule[0]), "2027-01-04")
  assert.equal(newYearsDay.reviews[0].date, "2026-12-26")
})
