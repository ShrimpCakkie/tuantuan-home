import { useLanguage } from "./language.jsx"
import {
  Bot, Compass, Download, House, LayoutGrid, Megaphone, MessageSquareWarning, ShieldCheck, UserRound,
} from "lucide-react"

const icons = {
  home: House,
  discover: Compass,
  assistant: Bot,
  space: LayoutGrid,
  profile: UserRound,
  "admin-messages": Megaphone,
  "admin-accounts": ShieldCheck,
  "admin-feedback": MessageSquareWarning,
  "admin-exports": Download,
}

export function BottomDock({ tabs, activeTab, onSelectTab, spaceUnread }) {
  const { t, language } = useLanguage()
  return (
    <nav className="bottom-dock" aria-label={t("主导航")}>
      {tabs.map((tab) => {
        const { id, label } = tab
        const Icon = icons[id]
        const hasUnread = id === "space" && spaceUnread > 0
        return (
          <button
            key={id}
            className="dock-tab"
            type="button"
            aria-label={t(label)}
            aria-description={hasUnread ? (language === "en" ? `${spaceUnread} unread messages` : `${spaceUnread} 条未读消息`) : undefined}
            aria-pressed={id === activeTab}
            onClick={() => onSelectTab(tab)}
          >
            <span className="dock-icon" aria-hidden="true">
              <Icon size={24} strokeWidth={1.8} focusable="false" />
              {hasUnread && <span className="dock-unread" />}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
