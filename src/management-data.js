import { eventStatus } from "./discover-data.js"
import { profileAccounts } from "./profile-data.js"
import { spaceClubs, spaceOccurrence, spaceProgram } from "./space-data.js"

export const managementRoles = {
  student: "学生",
  organizer: "社团管理",
  reviewer: "教师",
  admin: "网站管理",
}

const accountDetails = {
  student: { campus: "犀浦校区", affiliation: "本科生" },
  organizer: { campus: "九里校区", affiliation: spaceClubs[0].name },
  reviewer: { campus: "九里校区", affiliation: "活动审核" },
  admin: { campus: "", affiliation: "网站管理" },
}

export function managementAccounts(profiles, overrides = []) {
  const accounts = Object.entries(profileAccounts).map(([role, { username }]) => ({
    id: role,
    schoolId: username,
    name: profiles[role].profile.displayName,
    department: profiles[role].profile.department,
    roles: role === "organizer" ? ["student", "organizer"] : [role],
    active: true,
    ...accountDetails[role],
  }))
  return [...accounts, {
    id: "demo-reviewer",
    schoolId: "DEMO-004",
    name: "陈思宁",
    department: "计算机与人工智能学院",
    campus: "犀浦校区",
    affiliation: "独立复审（演示）",
    roles: ["reviewer"],
    active: false,
  }].map((account) => ({ ...account, ...overrides.find(({ id }) => id === account.id) }))
}

export const messageAudiences = {
  all: "全站",
  student: "学生",
  reviewer: "教师",
  organizer: "社团负责人",
}

export const messageTypes = ["公告", "活动变更", "活动取消", "紧急通知"]

export const siteMessages = [
  {
    id: "december-activities",
    title: "12 月校园活动报名提醒",
    body: "12 月校园活动已在「发现」页陆续上线。请在报名之前查看活动日期、地点和参与要求。如有活动安排方面的疑问，可向社团管理者提交活动反馈。遇到登录、筛选或页面显示问题，可向网站管理者反馈。",
    audiences: ["all"],
    kind: "公告",
    active: true,
    at: "2026-12-05T20:00:00+08:00",
  },
  {
    id: "service-window",
    title: "站点维护时段调整",
    body: "原定周五晚上的站点维护已延期，新的维护时间会另行通知。",
    audiences: ["reviewer", "organizer"],
    kind: "公告",
    active: false,
    at: "2026-12-03T18:00:00+08:00",
  },
]

export const feedbackTypes = ["功能异常", "页面显示", "账号与权限", "使用建议"]
export const feedbackStates = ["待处理", "复审中", "已处理"]

export const siteFeedback = [
  {
    id: "site-date-filter",
    title: "日期筛选结果未及时更新",
    kind: "功能异常",
    target: "发现页日期筛选",
    body: "清除日期后，筛选框已恢复，但活动列表仍停留在上一组结果。",
    evidence: "模拟复现：选一个日期，应用后点击清除筛选。",
    status: "待处理",
    private: true,
  },
  {
    id: "site-review-description",
    title: "活动审核提示需要复核",
    kind: "页面显示",
    target: "教师空间 · 活动审核",
    body: "高风险活动的确认提示缺少安全预案的说明，建议核对文案。",
    evidence: "在待审核列表中打开一条高风险活动后查看底部提示。",
    status: "复审中",
    assignee: "reviewer",
    decision: "请核对审核步骤和确认提示是否一致。",
    private: true,
  },
  {
    id: "site-announcement-layout",
    title: "小屏幕上公告文字换行异常",
    kind: "页面显示",
    target: "站务通知",
    body: "在窄屏上展开较长公告时，部分文字超出了显示区域。",
    evidence: "模拟材料：窄屏浏览场景。",
    status: "已处理",
    decision: "已登记换行适配建议。",
    private: true,
  },
]

export const organizerClub = spaceClubs.find(({ id }) => id === "photography")
const photoWalk = spaceOccurrence(spaceProgram.find(({ id }) => id === "space-photo-walk"), "2026-11")
const photographyCover = { ...photoWalk.coverImage, alt: "" }
const artCategory = "艺术体验与审美修养"

const localTime = (day, time) => `${day}T${time}:00+08:00`
const reviewSchedule = (day, start, end) => ({
  startsAt: localTime(day, start),
  endsAt: localTime(day, end),
})
const reviewRegistration = (firstDay, lastDay, capacity, registeredCount = 0) => ({
  opensAt: localTime(firstDay, "09:00"),
  closesAt: localTime(lastDay, "18:00"),
  capacity,
  registeredCount,
})

export const reviewLabels = {
  draft: "草稿",
  pending: "待审核",
  returned: "待修改",
  approved: "已发布",
  rejected: "已驳回",
}

export const reviewEvents = [
  {
    id: "review-photo-share",
    clubId: organizerClub.id,
    department: organizerClub.name,
    title: "校园光影分享会",
    category: artCategory,
    creditHours: 2,
    schedule: reviewSchedule("2026-12-18", "18:30", "20:00"),
    registration: reviewRegistration("2026-12-08", "2026-12-17", 60),
    coverImage: photographyCover,
    venue: "犀浦校区图书馆报告厅",
    requirements: "本校学生，携带学生证",
    summary: "分享校园摄影作品，交流拍摄技巧。",
    risk: "低",
    status: "pending",
    history: [{ status: "pending", at: localTime("2026-12-04", "16:20") }],
  },
  {
    id: "review-library-volunteer",
    department: "青年志愿者协会",
    title: "社区图书整理志愿服务",
    category: "社会实践与志愿服务",
    creditHours: 2,
    schedule: reviewSchedule("2026-12-20", "09:00", "11:00"),
    registration: { ...reviewRegistration("2026-12-09", "2026-12-19", 30), closesAt: localTime("2026-12-19", "12:00") },
    venue: "九里校区社区服务中心",
    requirements: "本校学生，穿便于活动的服装",
    summary: "协助图书分类、整理和上架。",
    risk: "高",
    riskDescription: "校外集体出行和搬运物资。",
    safetyPlan: "出发前清点人员，按小组行动，现场设置带队负责人并登记应急联络方式。",
    emergencyContact: "青年志愿者协会现场负责人",
    status: "pending",
    history: [{ status: "pending", at: localTime("2026-12-05", "09:30") }],
  },
  {
    ...photoWalk,
    id: "review-photo-walk",
    category: artCategory,
    creditHours: 2,
    registration: reviewRegistration("2026-10-26", "2026-11-04", 24, 21),
    requirements: "携带手机或相机",
    risk: "低",
    status: "approved",
    history: [
      { status: "pending", at: localTime("2026-10-19", "14:15") },
      { status: "approved", at: localTime("2026-10-21", "10:25") },
    ],
  },
  {
    id: "review-architecture",
    clubId: organizerClub.id,
    department: organizerClub.name,
    title: "校园建筑摄影交流会",
    category: artCategory,
    creditHours: 2,
    schedule: reviewSchedule("2026-11-21", "14:00", "16:00"),
    registration: reviewRegistration("2026-11-14", "2026-11-20", 20, 19),
    coverImage: photographyCover,
    venue: "犀浦校区学生活动中心",
    requirements: "可带一张自己的建筑摄影作品参与交流",
    summary: "一起看校园建筑摄影作品，交流构图与选景。",
    risk: "低",
    status: "approved",
    history: [{ status: "approved", at: localTime("2026-11-11", "12:20") }],
  },
  {
    id: "review-night-photo",
    clubId: organizerClub.id,
    department: organizerClub.name,
    title: "校园夜景摄影练习",
    category: artCategory,
    creditHours: 1,
    schedule: reviewSchedule("2026-12-23", "19:00", "20:00"),
    registration: reviewRegistration("2026-12-10", "2026-12-22", 20),
    coverImage: photographyCover,
    venue: "犀浦校区图书馆南门",
    requirements: "携带手机或相机",
    summary: "练习低照度下的取景和曝光，拍摄校园夜景。",
    risk: "中",
    status: "returned",
    reason: "请补充夜间集合地点和结束后的返程安排。",
    history: [
      { status: "pending", at: localTime("2026-12-02", "15:15") },
      { status: "returned", at: localTime("2026-12-03", "10:20") },
    ],
  },
  {
    id: "review-winter-exhibition",
    clubId: organizerClub.id,
    department: organizerClub.name,
    title: "校园冬日影像展",
    category: artCategory,
    creditHours: 1,
    schedule: reviewSchedule("2026-12-26", "14:00", "16:00"),
    registration: reviewRegistration("2026-12-16", "2026-12-25", 40),
    coverImage: photographyCover,
    venue: "犀浦校区学生活动中心",
    requirements: "向全校同学开放",
    summary: "展出社员近期拍摄的校园冬日作品。",
    risk: "低",
    status: "rejected",
    reason: "场地未确认，原定展出时间与场地安排冲突。",
    history: [
      { status: "pending", at: localTime("2026-12-02", "16:05") },
      { status: "rejected", at: localTime("2026-12-04", "17:10") },
    ],
  },
]

export const creditRecords = [
  {
    activityId: "review-photo-walk",
    status: "待确认",
    roster: [{ accountId: "student", attended: true, hours: 2 }, { accountId: "organizer", attended: false, hours: 0 }],
  },
]

export const appealRecords = [
  {
    activityId: "review-winter-exhibition",
    kind: "活动驳回申诉",
    status: "待分派",
    reason: "已和场地负责人确认新的展出时段，希望补交场地确认后重新审核。",
    at: localTime("2026-12-05", "11:50"),
  },
]

export const clubFeedback = [
  {
    id: "club-venue",
    title: "图书馆报告厅怎么走？",
    target: "校园光影分享会",
    body: "这是我第一次去报告厅，想确认从图书馆哪个入口进去。活动当天会有指引吗？",
    kind: "地点咨询",
    status: "待处理",
  },
  {
    id: "club-credit",
    title: "普通参与者可以拿到几个学时？",
    target: photoWalk.title,
    body: "我是第一次参加摄影漫步，需要签到和签退才能拿到学时吗？",
    kind: "学时咨询",
    status: "复审中",
    decision: "正在核对签到记录和学时说明。",
    private: true,
  },
  {
    id: "club-privacy",
    title: "能帮忙处理评论里的联系方式吗？",
    target: "校园建筑摄影交流会",
    body: "交流会评论里有同学留下了联系方式，麻烦帮忙确认一下。",
    kind: "隐私投诉",
    status: "已处理",
    decision: "已收到反馈。转发活动评论时会先隐藏个人联系方式。",
    private: true,
  },
]

const reviewNotices = [
  {
    id: "notice-review",
    audiences: ["reviewer"],
    kind: "审核提醒",
    title: "社区图书整理志愿服务 · 待审核",
    body: "已收到新的活动申请。提交审核结论前，请查看校外活动的安全预案。",
    at: localTime("2026-12-05", "09:30"),
  },
  {
    id: "notice-returned",
    audiences: ["organizer"],
    kind: "审核结果",
    title: "校园夜景摄影练习 · 待修改",
    body: "请补充夜间集合地点和结束后的返程安排。",
    at: localTime("2026-12-03", "10:20"),
  },
]

export function managementNotices(role, messages = siteMessages) {
  return [...messages.filter((message) => message.active), ...reviewNotices]
    .filter(({ audiences }) => audiences.includes("all") || audiences.includes(role) || (role === "organizer" && audiences.includes("student")))
    .sort((left, right) => right.at.localeCompare(left.at))
}

export function exportEventPreviews(discoverEvents, now = Date.now(), assessments = reviewEvents) {
  const discoverRows = discoverEvents.map((event) => ({
    event, reviewState: reviewLabels.approved, activityState: eventStatus(event, now),
  }))
  const publishedIds = new Set(discoverEvents.map(({ id }) => id))
  const reviewRows = assessments.filter(({ id, status }) => !publishedIds.has(id) && status !== "draft").map((event) => ({
    event, reviewState: reviewLabels[event.status],
    activityState: event.status === "approved" ? eventStatus(event, now) : "未公开",
  }))
  return [...discoverRows, ...reviewRows].sort((left, right) =>
    (right.event.schedule.startsAt ?? "").localeCompare(left.event.schedule.startsAt ?? ""))
}

const dateTime = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric", month: "numeric", day: "numeric",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
})

const dateTime12 = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric", month: "numeric", day: "numeric",
  hour: "numeric", minute: "2-digit", hour12: true,
})

export function managementDateTime(value, format) {
  return value ? (format === "12h" ? dateTime12 : dateTime).format(new Date(value)) : "未指定"
}
