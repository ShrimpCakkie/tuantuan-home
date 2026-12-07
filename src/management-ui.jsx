import { ChevronRight } from "lucide-react"
import { useId, useState } from "react"
import { useAppSettings } from "./app-settings.js"
import { assetUrl } from "./components.jsx"
import { DetailDialog } from "./detail-dialog.jsx"
import { managementDateTime } from "./management-data.js"
import "./management.css"

export function RecordLink({ title, meta, description, onClick }) {
  return (
    <button className="management-record-link" type="button" onClick={onClick}>
      <span className="management-row-copy">
        <strong>{title}</strong>
        {meta && <span className="management-meta">{meta}</span>}
        {description && <span className="management-excerpt">{description}</span>}
      </span>
      <ChevronRight size={18} aria-hidden="true" />
    </button>
  )
}

export function ManagementDialog({ title, cover, onClose, children }) {
  const titleId = useId()
  return (
    <DetailDialog labelledBy={titleId} onClose={onClose}>
      <div className="discover-detail-scroll">
        {cover && (
          <img
            className="discover-detail-cover"
            src={assetUrl(cover.src)}
            width={cover.width}
            height={cover.height}
            alt={cover.alt}
          />
        )}
        <div className={`discover-detail-body management-detail-body${cover ? " management-detail-body--covered" : ""}`}>
          <h2 id={titleId}>{title}</h2>
          {children}
        </div>
      </div>
    </DetailDialog>
  )
}

export function DetailFacts({ entries }) {
  return (
    <dl className="discover-facts management-facts">
      {entries.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  )
}

export function ManagementTime({ value }) {
  const { timeFormat } = useAppSettings()
  return value ? <time dateTime={value}>{managementDateTime(value, timeFormat)}</time> : "未指定"
}

export function FeedbackDetails({ record, assigneeName }) {
  const facts = [
    ["类型", record.kind],
    ["涉及", record.target],
    ["处理状态", record.status],
    ["可见范围", record.private ? "私密" : "公开"],
  ]
  if (assigneeName) facts.push(["复审人", assigneeName])

  return (
    <>
      <DetailFacts entries={facts} />
      <section><h3>问题说明</h3><p>{record.body}</p></section>
      <section><h3>证据说明</h3><p>{record.evidence || "暂无证据说明"}</p></section>
      <section><h3>处理意见</h3><p>{record.decision || "暂无处理意见"}</p></section>
    </>
  )
}

export function PreviewForm({ children, onSave }) {
  return <form className="management-form" onSubmit={(event) => {
    event.preventDefault()
    if (onSave) onSave(new FormData(event.currentTarget), event.nativeEvent.submitter?.value, event.currentTarget)
  }}>{children}</form>
}

export function PreviewChoices({ legend, options, initial, exclusive, name = "choices" }) {
  const [choices, setChoices] = useState(initial)
  function changeChoice(value, checked) {
    if (!checked) {
      setChoices((previous) => previous.filter((choice) => choice !== value))
    } else if (exclusive.includes(value)) {
      setChoices([value])
    } else {
      setChoices((previous) => [...previous.filter((choice) => !exclusive.includes(choice)), value])
    }
  }

  return (
    <fieldset className="management-choices">
      <legend>{legend}</legend>
      <div>
        {Object.entries(options).map(([value, label]) => (
          <label className="management-check" key={value}>
            <input
              type="checkbox" name={name} value={value}
              checked={choices.includes(value)}
              onChange={(event) => changeChoice(value, event.target.checked)}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
