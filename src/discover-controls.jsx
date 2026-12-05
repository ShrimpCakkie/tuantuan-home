import { CalendarDays, ChevronDown, Search, X } from "lucide-react"
import { useRef, useState } from "react"
import { categories, statuses } from "./discover-data.js"
import { shortDate } from "./home-data.js"

const periods = [
  ["am", "上午"],
  ["pm", "下午"],
  ["any", "不限"],
]

export function DiscoverSearch({
  query, onChange, label = "搜索活动", placeholder = "搜索活动、社团或地点",
}) {
  const input = useRef(null)

  return (
    <div className="discover-search" role="search">
      <Search size={20} aria-hidden="true" />
      <input
        ref={input}
        type="search"
        value={query}
        aria-label={label}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      {query && (
        <button type="button" aria-label="清除搜索" onClick={() => {
          onChange("")
          input.current.focus()
        }}>
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

function FilterSelect({ label, value, options, fallback, onChange }) {
  return (
    <label className="discover-picker">
      <span>{label}</span>
      <strong aria-hidden="true">{value || fallback}</strong>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{fallback}</option>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
      <ChevronDown size={14} aria-hidden="true" />
    </label>
  )
}

export function DiscoverFilters({ filters, onChange, count }) {
  const [draft, setDraft] = useState(null)
  const trigger = useRef(null)
  const { category, status, date, period } = filters
  const periodText = period === "any" ? "" : periods.find(([value]) => value === period)[1]
  const dateText = [date && shortDate(date), periodText].filter(Boolean).join(" · ")
  const conditions = [category, dateText, status].filter(Boolean)

  function closeDatePanel() {
    setDraft(null)
    trigger.current.focus({ preventScroll: true })
  }

  function applyDateFilter(event) {
    event.preventDefault()
    onChange(draft)
    closeDatePanel()
  }

  return (
    <section className="discover-filters" aria-label="筛选活动">
      <div className="discover-pickers">
        <FilterSelect
          label="活动类别"
          value={category}
          options={categories}
          fallback="全部"
          onChange={(value) => onChange({ category: value })}
        />
        <button
          ref={trigger}
          className="discover-picker discover-date-trigger"
          type="button"
          aria-expanded={Boolean(draft)}
          aria-controls={draft ? "discover-date-panel" : undefined}
          onClick={() => setDraft(draft ? null : { date, period })}
        >
          <span>日期选择</span>
          <strong>{dateText || "不限日期"}</strong>
          <ChevronDown size={14} aria-hidden="true" />
        </button>
        <FilterSelect
          label="活动状态"
          value={status}
          options={statuses}
          fallback="全部状态"
          onChange={(value) => onChange({ status: value })}
        />
      </div>

      {draft && (
        <form
          className="discover-date-panel"
          id="discover-date-panel"
          aria-label="活动日期和时段"
          onSubmit={applyDateFilter}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault()
              closeDatePanel()
            }
          }}
        >
          <label className="discover-date-input">
            <span><CalendarDays size={16} aria-hidden="true" /> 选择日期</span>
            <input
              type="date"
              value={draft.date}
              onChange={(event) => setDraft({ ...draft, date: event.target.value })}
            />
          </label>
          <button
            className="discover-text-button"
            type="button"
            disabled={!draft.date}
            onClick={() => setDraft({ ...draft, date: "" })}
          >
            不限日期
          </button>
          <fieldset className="discover-period">
            <legend>活动时段</legend>
            {periods.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={draft.period === value}
                onClick={() => setDraft({ ...draft, period: value })}
              >
                {label}
              </button>
            ))}
          </fieldset>
          <div className="discover-date-actions">
            <button className="discover-text-button" type="button" onClick={() => setDraft({ date: "", period: "any" })}>
              返回默认
            </button>
            <button className="discover-secondary" type="button" onClick={closeDatePanel}>取消</button>
            <button className="discover-primary" type="submit">应用筛选</button>
          </div>
        </form>
      )}

      <div className="discover-filter-summary">
        <p role="status">
          {conditions.length > 0 && `${conditions.join(" · ")} · `}{count} 个活动
        </p>
        <button
          className="discover-text-button"
          type="button"
          disabled={conditions.length === 0}
          onClick={() => {
            onChange({ category: "", status: "", date: "", period: "any" })
            setDraft(null)
          }}
        >
          清除筛选
        </button>
      </div>
    </section>
  )
}
