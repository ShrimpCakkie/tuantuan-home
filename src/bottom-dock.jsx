import { Bot, Compass, House, LayoutGrid, UserRound } from "lucide-react"

const tabs = [
  { id: "home", label: "首页", Icon: House },
  { id: "discover", label: "发现", Icon: Compass },
  { id: "assistant", label: "团团", Icon: Bot },
  { id: "space", label: "空间", Icon: LayoutGrid },
  { id: "profile", label: "我的", Icon: UserRound },
]

export function BottomDock({ activeTab, onSelectTab, spaceUnread }) {
  return (
    <nav className="bottom-dock" aria-label="主导航">
      {tabs.map(({ id, label, Icon }) => (
        <button
          key={id}
          className="dock-tab"
          type="button"
          aria-label={label}
          aria-description={id === "space" && spaceUnread > 0 ? `${spaceUnread} 条未读消息` : undefined}
          aria-pressed={id === activeTab}
          onClick={() => onSelectTab(id)}
        >
          <span className="dock-icon" aria-hidden="true">
            <Icon size={24} strokeWidth={1.8} focusable="false" />
            {id === "space" && spaceUnread > 0 && <span className="dock-unread" />}
          </span>
        </button>
      ))}
    </nav>
  )
}
