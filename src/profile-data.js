export const profileRoot = "#/profile"

const toggle = (name, label, initial = false) => ({ name, label, initial })
const select = (name, label, options) => ({ name, label, options, initial: options[0][0] })

export const profileAccounts = {
  student: {
    label: "学生",
    username: "20240001",
    displayName: "周同学",
    department: "计算机科学与技术学院",
    email: "lin.xiao@example.edu",
    preferences: {
      title: "活动偏好",
      fields: [
        toggle("accessibleFirst", "优先显示无障碍信息完整的活动"),
        toggle("hideClosed", "隐藏已截止报名的活动"),
      ],
    },
  },
  organizer: {
    label: "社团组织者",
    username: "20230018",
    displayName: "陈禾",
    department: "社团联合会",
    email: "chen.he@example.edu",
    preferences: {
      title: "活动发布",
      fields: [
        toggle("reviewResults", "审核结果通知", true),
        toggle("capacity", "名额不足提醒"),
        toggle("checklist", "发布时提示填写无障碍信息", true),
      ],
    },
  },
  reviewer: {
    label: "教师审核员",
    username: "T0231",
    displayName: "周宁",
    department: "学生工作处",
    email: "zhou.ning@example.edu",
    preferences: {
      title: "审核偏好",
      fields: [
        toggle("newReview", "新审核请求通知", true),
        toggle("accessReview", "审核时提示检查无障碍信息", true),
        select("reviewSort", "审核队列排序", [["oldest", "提交最早优先"], ["soonest", "活动最早优先"]]),
      ],
    },
  },
  admin: {
    label: "账户管理员",
    username: "A0042",
    displayName: "许舟",
    department: "信息化办公室",
    email: "xu.zhou@example.edu",
    preferences: {
      title: "账户管理",
      fields: [
        toggle("accountChanges", "账户变更通知"),
        select("auditPeriod", "默认审计范围", [["7", "最近 7 天"], ["30", "最近 30 天"], ["90", "最近 90 天"]]),
      ],
    },
  },
}

export const profileFields = [
  { name: "displayName", label: "姓名", type: "text", maxLength: 60, required: true, autoComplete: "name" },
  { name: "department", label: "院系 / 部门", type: "text", maxLength: 100 },
  { name: "email", label: "校园邮箱", type: "email", maxLength: 254, autoComplete: "email" },
  {
    name: "phone", label: "联系电话", type: "tel", maxLength: 30, autoComplete: "tel",
    pattern: String.raw`[+]?[0-9\(\) \-]{5,30}`,
  },
]

const commonSettings = {
  privacy: {
    id: "privacy",
    title: "账户与隐私",
    fields: [
      toggle("shareContact", "允许活动主办方查看校园邮箱"),
      toggle("showAccommodationForm", "报名时显示便利措施申请入口"),
    ],
  },
  notifications: {
    id: "notifications",
    title: "通知与提醒",
    fields: [
      toggle("systemNotices", "系统通知", true),
      toggle("profileNotices", "资料变更提醒", true),
      { ...toggle("quietHours", "夜间开启免打扰"), heading: "通知免打扰" },
      select("quietStart", "开始时间", [["22:00", "22:00"], ["23:00", "23:00"], ["00:00", "00:00"]]),
      select("quietEnd", "结束时间", [["08:00", "08:00"], ["07:00", "07:00"], ["09:00", "09:00"]]),
    ],
  },
  calendar: {
    id: "calendar",
    title: "日历与时间",
    fields: [
      select("weekStart", "每周起始日", [["monday", "周一"], ["sunday", "周日"]]),
      select("timeFormat", "时间格式", [["24h", "24 小时制"], ["12h", "12 小时制"]]),
    ],
  },
  accessibility: {
    id: "accessibility",
    title: "无障碍",
    fields: [
      { ...select("textSize", "文字大小", [["standard", "标准"], ["large", "较大"], ["extra", "特大"]]), heading: "视障与低视力辅助" },
      toggle("contrast", "高对比度"),
      toggle("motion", "减少动态效果"),
      toggle("focus", "增强键盘焦点"),
      toggle("readableSpacing", "增加行距"),
      toggle("largeTargets", "放大按钮和输入区域"),
      toggle("underlineLinks", "给链接加下划线"),
      toggle("announcePage", "翻页后将焦点移到主标题", true),
      { ...toggle("captions", "优先开启字幕"), heading: "听障辅助" },
      toggle("visualAlerts", "在页面显示文字通知"),
      toggle("hearingAccess", "活动详情显示字幕与文字资料信息"),
    ],
  },
  data: { id: "data", title: "数据与设备" },
  help: { id: "help", title: "帮助与反馈" },
}

export function settingsPages(role) {
  return [
    commonSettings.privacy,
    commonSettings.notifications,
    { id: "preferences", ...profileAccounts[role].preferences },
    commonSettings.calendar,
    commonSettings.accessibility,
    commonSettings.data,
    commonSettings.help,
  ]
}

export function resolveProfile(role, saved) {
  const account = profileAccounts[role]
  return Object.fromEntries(profileFields.map(({ name, maxLength, required }) => {
    const stored = saved?.[name]
    const value = typeof stored === "string" ? stored.trim().slice(0, maxLength) : undefined
    return [name, value === undefined || (required && !value) ? account[name] ?? "" : value]
  }))
}

export function resolveSettings(role, saved) {
  const fields = settingsPages(role).flatMap(({ fields }) => fields ?? [])
  return Object.fromEntries(fields.map(({ name, options, initial }) => {
    const value = saved?.[name]
    const valid = options ? options.some(([option]) => option === value) : typeof value === "boolean"
    return [name, valid ? value : initial]
  }))
}

export const profileSessionKey = "tuantuan.profile.session.v1"
const legacySettingsKey = "clubhub-settings-preview-v1"
const legacyStudentSessionKey = "clubhub-demo-login-student"

export function profileStorageKeys(role) {
  return {
    profile: `clubhub-profile-preview-${role}`,
    settings: `clubhub-settings-preview-${role}`,
    feedback: `clubhub-settings-preview-${role}-feedback`,
  }
}

export const profileStorageNames = new Set([
  profileSessionKey,
  legacySettingsKey,
  legacyStudentSessionKey,
  ...Object.keys(profileAccounts).flatMap((role) => Object.values(profileStorageKeys(role))),
])

function read(storage, key, json = true) {
  try {
    const value = storage?.getItem(key) ?? null
    return json ? JSON.parse(value) : value
  } catch {
    return null
  }
}

export function readProfileState(storage) {
  const savedSession = read(storage, profileSessionKey)
  const session = typeof savedSession?.role === "string" && Object.hasOwn(profileAccounts, savedSession.role) && typeof savedSession.signedIn === "boolean"
    ? savedSession
    : { role: "student", signedIn: read(storage, legacyStudentSessionKey, false) !== "out" }

  const records = Object.fromEntries(Object.keys(profileAccounts).map((role) => {
    const keys = profileStorageKeys(role)
    const legacy = role === "student" ? read(storage, legacySettingsKey) : null
    return [role, {
      profile: resolveProfile(role, read(storage, keys.profile)),
      settings: resolveSettings(role, read(storage, keys.settings) ?? legacy),
      feedback: read(storage, keys.feedback, false)?.slice(0, 1000) ?? "",
    }]
  }))

  return { session, records }
}
