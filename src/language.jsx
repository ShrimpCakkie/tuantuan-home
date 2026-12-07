import { createContext, useCallback, useContext, useEffect, useState } from "react"
import { readDemoState, standalone, writeDemoState } from "./demo-api.js"

const translations = {
  "我的": "Profile", "首页": "Home", "发现": "Discover", "空间": "Workspace", "团团": "Tuantuan",
  "站务": "Announcements", "权限": "Permissions", "反馈": "Feedback", "导出": "Exports",
  "主导航": "Main navigation", "界面语言": "Language", "返回": "Back",
  "账户与隐私": "Account and privacy", "通知与提醒": "Notifications and reminders",
  "活动偏好": "Activity preferences", "活动发布": "Activity publishing", "审核偏好": "Review preferences",
  "账户管理": "Account management", "日历与时间": "Calendar and time", "无障碍": "Accessibility",
  "数据与设备": "Data and devices", "帮助与反馈": "Help and feedback", "个人资料": "Personal information",
  "更改个人资料": "Edit profile", "演示账号登录": "Demo account sign-in", "登录": "Sign in", "未登录": "Signed out",
  "切换账号": "Switch account", "退出登录": "Sign out", "跳到主要内容": "Skip to main content",
  "允许活动主办方查看校园邮箱": "Share campus email with activity organizers",
  "报名时显示便利措施申请入口": "Show accommodation requests during registration",
  "系统通知": "System notifications", "资料变更提醒": "Profile change alerts",
  "通知免打扰": "Do not disturb", "夜间开启免打扰": "Enable overnight do not disturb",
  "开始时间": "Start time", "结束时间": "End time", "每周起始日": "First day of week",
  "时间格式": "Time format", "周一": "Monday", "周日": "Sunday", "24 小时制": "24-hour",
  "12 小时制": "12-hour", "文字大小": "Text size", "标准": "Standard", "较大": "Large", "特大": "Extra large",
  "高对比度": "High contrast", "减少动态效果": "Reduce motion", "增强键盘焦点": "Enhanced keyboard focus", "增加行距": "Increase line spacing",
  "优先显示无障碍信息完整的活动": "Prioritize activities with accessibility information",
  "隐藏已截止报名的活动": "Hide activities with closed registration",
  "审核结果通知": "Review result alerts", "名额不足提醒": "Low capacity alerts", "发布时提示填写无障碍信息": "Remind me to add accessibility information",
  "新审核请求通知": "New review alerts", "复审时提示检查无障碍信息": "Remind me to check accessibility",
  "审核队列排序": "Review queue order", "提交最早优先": "Oldest submissions first", "活动最早优先": "Earliest activities first",
  "账户变更通知": "Account change alerts", "默认审计范围": "Default audit period",
  "设置已保存到此设备。": "Settings saved on this device.",
  "设置已生效，浏览器未能保存。": "Settings applied for this session.",
  "恢复默认设置": "Restore defaults", "已恢复默认设置。": "Defaults restored.",
  "确定恢复当前角色的默认设置吗？": "Restore the default settings for this role?",
  "扫一扫": "Scan QR code", "打开相机": "Open camera", "相机启动中…": "Starting camera…",
  "关闭": "Close", "打开活动": "Open activity", "输入活动码": "Enter an activity code",
  "活动码无效，请检查后重试。": "Unknown activity code. Check the code and try again.",
  "请将活动二维码放入取景框": "Position the activity QR code in the frame",
  "当前页面无法调用相机，请在浏览器中打开演示。": "Open the demo directly in a browser to use the camera.",
  "无法打开相机。请检查相机权限或手动输入活动码。": "Camera unavailable. Check camera permissions or enter the activity code.",
  "发现活动": "Discover activities", "我的收藏": "Favorites", "最近浏览": "Recently viewed",
  "我的日程": "My schedule", "全部日程": "All events", "收起日程": "Collapse schedule",
  "近期热门": "Popular now", "发现更多": "Discover more", "站务消息": "Announcements",
  "活动类别": "Category", "全部": "All", "日期选择": "Date", "不限日期": "Any date",
  "活动状态": "Status", "全部状态": "Any status", "活动时段": "Time of day", "选择日期": "Choose date",
  "上午": "Morning", "下午": "Afternoon", "不限": "Any time", "返回默认": "Reset to defaults",
  "取消": "Cancel", "应用筛选": "Apply filters", "清除筛选": "Clear filters", "清除搜索": "Clear search",
  "搜索活动": "Search activities", "搜索活动、社团或地点": "Search activities, clubs or venues",
  "没有符合条件的活动": "No matching activities", "还没有收藏的活动": "No favorites yet",
  "学号": "Student ID", "密码": "Password", "学号或工号": "Student or staff ID",
  "学校统一身份认证": "University single sign-on", "登录遇到问题": "Sign-in help",
  "用户注册": "Register", "使用演示账号": "Use a demo account",
  "账号权限": "Account permissions", "网站问题反馈": "Website feedback", "信息导出": "Export data",
}

const key = "tuantuan.language"
const LanguageContext = createContext({ language: "zh-CN", t: (text) => text })

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    try { return localStorage.getItem(key) === "en" ? "en" : "zh-CN" } catch { return "zh-CN" }
  })

  useEffect(() => {
    if (standalone) return
    let active = true
    let initialLanguage = null
    try { initialLanguage = localStorage.getItem(key) } catch {}
    readDemoState().then(({ student }) => {
      if (active && ["en", "zh-CN"].includes(student?.language) && localStorage.getItem(key) === (initialLanguage ?? language))
        setLanguage(student.language)
    }).catch(() => {})
    return () => { active = false }
  }, [])

  function changeLanguage(next) {
    setLanguage(next)
    if (!standalone) writeDemoState("student", "language", next).catch(() => {})
  }

  useEffect(() => {
    document.documentElement.lang = language
    try { localStorage.setItem(key, language) } catch { /* Language remains active for this visit. */ }
  }, [language])

  const t = useCallback((text) => language === "en" && Object.hasOwn(translations, text) ? translations[text] : text, [language])
  return <LanguageContext.Provider value={{ language, setLanguage: changeLanguage, t }}>{children}</LanguageContext.Provider>
}

export const useLanguage = () => useContext(LanguageContext)
