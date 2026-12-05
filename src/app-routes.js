import { profileRoot } from "./profile-data.js"

const siteName = "交大团团"
const profileTab = { id: "profile", href: profileRoot, label: "我的" }

export const campusTabs = [
  { id: "home", href: "#/", label: "首页", title: siteName },
  { id: "discover", href: "#/discover", label: "发现", title: `发现活动 · ${siteName}` },
  { id: "assistant", href: "#/assistant", label: "团团", title: `团团 · ${siteName}` },
  { id: "space", href: "#/space", label: "空间", title: `空间 · ${siteName}` },
  profileTab,
]

export const adminTabs = [
  { id: "admin-messages", href: "#/admin/messages", label: "站务", heading: "站务消息" },
  { id: "admin-accounts", href: "#/admin/accounts", label: "权限", heading: "账号权限" },
  { id: "admin-feedback", href: "#/admin/feedback", label: "反馈", heading: "网站问题反馈" },
  { id: "admin-exports", href: "#/admin/exports", label: "导出", heading: "信息导出" },
  profileTab,
]

export function resolveAppRoute(hash, { role, signedIn }) {
  const effectiveRole = signedIn ? role : "student"
  const path = hash.split("?")[0]

  if (path === profileRoot || path.startsWith(`${profileRoot}/`)) {
    return { tab: profileTab, hash }
  }

  if (effectiveRole === "admin") {
    const tab = adminTabs.find(({ href }) => href === path)
    return tab ? { tab, hash } : { tab: adminTabs[0], hash: adminTabs[0].href }
  }

  if (path === "#/admin" || path.startsWith("#/admin/")) {
    return { tab: profileTab, hash: profileRoot }
  }

  const spaceTab = campusTabs.find(({ id }) => id === "space")
  if (path === spaceTab.href || path.startsWith(`${spaceTab.href}/`)) {
    return { tab: spaceTab, hash: effectiveRole === "student" ? hash : spaceTab.href }
  }

  const tab = campusTabs.find(({ href }) => href === path) ?? campusTabs[0]
  return { tab, hash }
}
