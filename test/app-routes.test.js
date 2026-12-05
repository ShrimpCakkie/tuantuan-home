import assert from "node:assert/strict"
import test from "node:test"
import { adminTabs, campusTabs, resolveAppRoute } from "../src/app-routes.js"

test("resolves the administrator tabs while sharing profile links", () => {
  const session = { role: "admin", signedIn: true }
  for (const tab of adminTabs) {
    assert.deepEqual(resolveAppRoute(tab.href, session), { tab, hash: tab.href })
  }
  const profile = "#/profile/preferences"
  assert.deepEqual(resolveAppRoute(profile, session), { tab: adminTabs[4], hash: profile })

  for (const hash of ["", "#/", "#/discover", "#/assistant", "#/space/map?day=2026-12-05", "#/admin/unknown"]) {
    assert.deepEqual(resolveAppRoute(hash, session), { tab: adminTabs[0], hash: adminTabs[0].href })
  }
})

test("returns non-admins and signed-out administrators to profile for admin URLs", () => {
  const sessions = [
    { role: "admin", signedIn: false },
    ...["student", "reviewer", "organizer"].map((role) => ({ role, signedIn: true })),
  ]
  for (const session of sessions) {
    for (const hash of ["#/admin", "#/admin/accounts", "#/admin/feedback?item=1"]) {
      assert.deepEqual(resolveAppRoute(hash, session), { tab: campusTabs[4], hash: "#/profile" })
    }
  }
})

test("limits student space subroutes to the student workspace", () => {
  const spaceTab = campusTabs[3]
  for (const hash of ["#/space/messages", "#/space/clubs/photography", "#/space/map?day=2026-12-05"]) {
    assert.deepEqual(resolveAppRoute(hash, { role: "student", signedIn: true }), { tab: spaceTab, hash })
    assert.deepEqual(resolveAppRoute(hash, { role: "reviewer", signedIn: false }), { tab: spaceTab, hash })
    for (const role of ["reviewer", "organizer"]) {
      assert.deepEqual(resolveAppRoute(hash, { role, signedIn: true }), { tab: spaceTab, hash: spaceTab.href })
    }
  }
})
