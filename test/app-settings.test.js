import assert from "node:assert/strict"
import test from "node:test"
import { formatClock, noticesEnabled } from "../src/app-settings.js"
import { resolveSettings } from "../src/profile-data.js"
import { calendarDays } from "../src/space-data.js"

test("shows the configured clock across midnight and noon", () => {
  assert.equal(formatClock("00:05", "12h"), "上午 12:05")
  assert.equal(formatClock("12:00", "12h"), "下午 12:00")
  assert.equal(formatClock("18:20", "24h"), "18:20")
})

test("applies the Beijing overnight quiet window without hiding stored messages", () => {
  const settings = { systemNotices: true, quietHours: true, quietStart: "22:00", quietEnd: "08:00" }
  assert.equal(noticesEnabled(settings, new Date("2026-12-06T23:00:00+08:00")), false)
  assert.equal(noticesEnabled(settings, new Date("2026-12-07T07:59:00+08:00")), false)
  assert.equal(noticesEnabled(settings, new Date("2026-12-07T08:00:00+08:00")), true)
  assert.equal(noticesEnabled({ ...settings, systemNotices: false }), false)
})

test("keeps older settings valid and starts December on the selected weekday grid", () => {
  const settings = resolveSettings("student", { weekStart: "sunday", visualAlerts: true })
  assert.equal(settings.visualAlerts, true)
  assert.equal(settings.captions, false)
  assert.equal(calendarDays("2026-12", settings.weekStart).indexOf("2026-12-01"), 2)
  assert.equal(calendarDays("2026-12", "monday").indexOf("2026-12-01"), 1)
})
