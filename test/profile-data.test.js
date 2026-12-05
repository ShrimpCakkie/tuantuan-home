import test from "node:test"
import assert from "node:assert/strict"
import { profileSessionKey, readProfileState, resolveSettings, settingsPages } from "../src/profile-data.js"

const storage = (values) => ({ getItem: (key) => values[key] ?? null })

test("defaults to the student account and restores the prototype options for all four roles", () => {
  const state = readProfileState(storage({}))
  assert.deepEqual(state.session, { role: "student", signedIn: true })
  assert.equal(state.records.student.profile.displayName, "周同学")
  assert.equal(state.records.student.settings.quietStart, "22:00")
  assert.equal(state.records.organizer.settings.reviewResults, true)
  assert.equal(state.records.reviewer.settings.reviewSort, "oldest")
  assert.equal(state.records.admin.settings.auditPeriod, "7")

  for (const [role, title] of Object.entries({
    student: "活动偏好", organizer: "活动发布", reviewer: "审核偏好", admin: "账户管理",
  })) {
    assert.equal(settingsPages(role).length, 7)
    assert.equal(settingsPages(role).find(({ id }) => id === "preferences").title, title)
  }
})

test("restores an active role and each role's own profile, preferences, and draft", () => {
  const state = readProfileState(storage({
    [profileSessionKey]: JSON.stringify({ role: "organizer", signedIn: false }),
    "clubhub-profile-preview-student": JSON.stringify({ displayName: "周晓", username: "ignored" }),
    "clubhub-profile-preview-organizer": JSON.stringify({ displayName: "陈和", department: "" }),
    "clubhub-settings-preview-student": JSON.stringify({ contrast: true }),
    "clubhub-settings-preview-organizer": JSON.stringify({ capacity: true }),
    "clubhub-settings-preview-organizer-feedback": "社团活动建议",
  }))
  assert.deepEqual(state.session, { role: "organizer", signedIn: false })
  assert.equal(state.records.student.profile.displayName, "周晓")
  assert.equal(state.records.student.profile.username, undefined)
  assert.equal(state.records.organizer.profile.displayName, "陈和")
  assert.equal(state.records.organizer.profile.department, "")
  assert.equal(state.records.student.settings.contrast, true)
  assert.equal(state.records.organizer.settings.contrast, false)
  assert.equal(state.records.organizer.settings.capacity, true)
  assert.equal(state.records.student.feedback, "")
  assert.equal(state.records.organizer.feedback, "社团活动建议")
})

test("falls back from invalid values and retains the student prototype's legacy settings", () => {
  const state = readProfileState(storage({
    [profileSessionKey]: '{"role":"unknown","signedIn":true}',
    "clubhub-demo-login-student": "out",
    "clubhub-profile-preview-student": '{"displayName":"  ","email":123}',
    "clubhub-settings-preview-v1": '{"textSize":"large","motion":true,"weekStart":"invalid","contrast":"true"}',
  }))
  assert.deepEqual(state.session, { role: "student", signedIn: false })
  assert.equal(state.records.student.profile.displayName, "周同学")
  assert.equal(state.records.student.profile.email, "lin.xiao@example.edu")
  assert.equal(state.records.student.settings.textSize, "large")
  assert.equal(state.records.student.settings.motion, true)
  assert.equal(state.records.student.settings.weekStart, "monday")
  assert.equal(state.records.student.settings.contrast, false)
  assert.equal(state.records.reviewer.settings.textSize, "standard")
  assert.equal(resolveSettings("student").motion, false)
  assert.equal(readProfileState({ getItem() { throw new Error("storage disabled") } }).session.signedIn, true)
})
