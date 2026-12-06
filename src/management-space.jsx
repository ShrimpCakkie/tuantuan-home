import { BookOpen, Plus } from "lucide-react"
import { useState } from "react"
import { ActivityApplication, ReviewDetails } from "./activity-review.jsx"
import { Portrait } from "./components.jsx"
import { useDetailSelection } from "./detail-dialog.jsx"
import { EventCard } from "./event-card.jsx"
import {
  appealRecords, clubFeedback, creditRecords, managementNotices, organizerClub, reviewEvents,
  reviewLabels, siteFeedback,
} from "./management-data.js"
import {
  DetailFacts, FeedbackDetails, ManagementDialog, ManagementTime, PreviewForm, RecordLink,
} from "./management-ui.jsx"
import { profileAccounts } from "./profile-data.js"
import { noticesEnabled, useAppSettings } from "./app-settings.js"

const activitiesById = new Map(reviewEvents.map((event) => [event.id, event]))
const organizerActivities = reviewEvents.filter(({ clubId }) => clubId === organizerClub.id)
const organizerStatuses = ["draft", "pending", "approved", "rejected"]
const teacherStatuses = ["pending", "returned", "approved", "rejected"]

function ActivityQueue({ organizer, onOpen }) {
  const { reviewSort } = useAppSettings()
  const [filter, setFilter] = useState(organizer ? "draft" : "pending")
  const options = organizer ? organizerStatuses : teacherStatuses
  const source = organizer ? organizerActivities : reviewEvents
  const groups = Object.fromEntries(options.map((status) => [status, source.filter((activity) =>
    activity.status === status || (organizer && status === "draft" && activity.status === "returned"),
  )]))
  const records = groups[filter]
  if (!organizer) records.sort((left, right) => reviewSort === "soonest"
    ? left.schedule.startsAt.localeCompare(right.schedule.startsAt)
    : (left.history?.[0]?.at ?? "").localeCompare(right.history?.[0]?.at ?? ""))
  return (
    <section className="management-section" aria-label={organizer ? "活动状态" : "审核列表"}>
      {organizer && <h2>活动状态</h2>}
      <div className="management-status-filter" role="group" aria-label="按审核状态查看">
        {options.map((status) => (
          <button key={status} type="button" aria-pressed={status === filter} onClick={() => setFilter(status)}>
            {reviewLabels[status]} <span>{groups[status].length}</span>
          </button>
        ))}
      </div>
      {records.length ? (
        <div className="popular-list management-activity-list">
          {records.map((activity) => (
            <EventCard
              key={activity.id}
              event={activity}
              preview
              coverFallback={<span className="management-cover-placeholder"><BookOpen size={32} aria-hidden="true" /></span>}
              status={organizer && activity.status === "returned" ? "草稿 · 待修改" : reviewLabels[activity.status]}
              onOpen={(_, button) => onOpen({ view: "activity", item: activity }, button)}
            />
          ))}
        </div>
      ) : <p className="management-empty" role="status">暂无此状态的活动</p>}
    </section>
  )
}

function CreditSection({ organizer, onOpen }) {
  const [selected, setSelected] = useState("")
  const now = Date.now()
  const available = organizerActivities.filter((activity) =>
    activity.status === "approved" &&
    Date.parse(activity.schedule.endsAt) <= now &&
    !creditRecords.some((record) => record.activityId === activity.id),
  )
  const selectedActivity = available.find(({ id }) => id === selected)
  return (
    <section className="management-section" aria-labelledby="space-credit-title">
      <h2 id="space-credit-title">活动完成与学时确认</h2>
      {organizer && (
        <div className="management-form management-credit-controls">
          <label>已结束活动
            <select value={selected} onChange={(event) => setSelected(event.target.value)}>
              <option value="">选择活动</option>
              {available.map(({ id, title }) => <option value={id} key={id}>{title}</option>)}
            </select>
          </label>
          <div className="management-actions">
            <button
              className="discover-secondary"
              type="button"
              disabled={!selectedActivity}
              onClick={(event) => onOpen({ view: "roster", item: selectedActivity }, event.currentTarget)}
            >填写出勤名单</button>
          </div>
        </div>
      )}
      <ul className="management-list">
        {creditRecords.map((record) => (
          <li key={record.activityId}>
            <RecordLink
              title={activitiesById.get(record.activityId).title}
              meta={`学时申请 · ${record.status}`}
              onClick={(event) => onOpen({ view: "credit", item: record }, event.currentTarget)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

function CreditDetails({ record, organizer, profiles }) {
  return (
    <>
      <DetailFacts entries={[["申请状态", record.status]]} />
      <section>
        <h3>出勤名单</h3>
        <ul className="management-list">
          {record.roster.map(({ accountId, attended, hours }) => (
            <li className="management-record management-row-copy" key={accountId}>
              <strong>{profiles[accountId].profile.displayName}</strong>
              <span className="management-meta">
                {profileAccounts[accountId].username} · {attended ? "出勤" : "缺勤"} · 拟认定 {hours} 学时
              </span>
            </li>
          ))}
        </ul>
      </section>
      {!organizer && record.status === "待确认" && (
        <section className="management-detail-section">
          <h3>确认结果</h3>
          <PreviewForm>
            <label>退回理由<textarea rows={3} maxLength={300} /></label>
            <div className="management-actions">
              <button className="discover-primary" type="submit" disabled>退回修改</button>
              <button className="discover-primary" type="submit" disabled>确认学时</button>
            </div>
          </PreviewForm>
        </section>
      )}
    </>
  )
}

function AttendanceFields({ name, schoolId, maxHours, children }) {
  const [attendance, setAttendance] = useState("")
  return (
    <fieldset className="management-roster-entry">
      <legend>{name} · {schoolId}</legend>
      {children}
      <div className="management-field-grid">
        <label>出勤
          <select value={attendance} onChange={(event) => setAttendance(event.target.value)}>
            <option value="">不计入</option>
            <option value="present">出勤</option>
            <option value="absent">缺勤</option>
          </select>
        </label>
        <label>拟认定学时
          <input type="number" min={0} max={maxHours} step={0.5} defaultValue={maxHours} disabled={attendance !== "present"} />
        </label>
      </div>
    </fieldset>
  )
}

function RosterEditor({ activity, profiles }) {
  return (
    <>
      <DetailFacts entries={[["已结束活动", activity.title], ["活动学时", activity.creditHours]]} />
      <PreviewForm>
        {["student", "organizer"].map((id) => (
          <AttendanceFields
            key={id}
            name={profiles[id].profile.displayName}
            schoolId={profileAccounts[id].username}
            maxHours={activity.creditHours}
          >
            {profiles[id].settings.shareContact && profiles[id].profile.email && (
              <p>校园邮箱：{profiles[id].profile.email}</p>
            )}
          </AttendanceFields>
        ))}
        <div className="management-actions">
          <button className="discover-primary" type="submit" disabled>提交学时确认</button>
        </div>
      </PreviewForm>
    </>
  )
}

function AppealDetails({ record, organizer }) {
  const activity = activitiesById.get(record.activityId)
  return (
    <>
      <DetailFacts entries={[
        ["申诉类型", record.kind],
        ["处理状态", record.status],
        ["提交时间", <ManagementTime value={record.at} />],
      ]} />
      <section><h3>申诉理由</h3><p>{record.reason}</p></section>
      <section><h3>原审核意见</h3><p>{activity.reason}</p></section>
      <section><h3>证明材料</h3><p>暂无附件</p></section>
      <section className="management-detail-section">
        <h3>{organizer ? "补充材料" : "分派独立复审"}</h3>
        {organizer ? (
          <PreviewForm>
            <label>补充证明材料<input type="file" accept=".pdf,.png,.jpg,.jpeg" /></label>
            <div className="management-actions">
              <button className="discover-primary" type="button" disabled>撤回申诉</button>
              <button className="discover-primary" type="submit" disabled>上传补充材料</button>
            </div>
          </PreviewForm>
        ) : (
          <PreviewForm>
            <label>独立复审教师
              <select defaultValue="">
                <option value="">请选择</option>
                <option>复审教师 B</option>
                <option>复审教师 C</option>
              </select>
            </label>
            <div className="management-actions">
              <button className="discover-primary" type="submit" disabled>确认分派</button>
            </div>
          </PreviewForm>
        )}
      </section>
    </>
  )
}

function AppealsSection({ onOpen }) {
  return (
    <section className="management-section" aria-labelledby="space-appeals-title">
      <h2 id="space-appeals-title">申诉</h2>
      <ul className="management-list">
        {appealRecords.map((record) => (
          <li key={record.activityId}>
            <RecordLink
              title={activitiesById.get(record.activityId).title}
              meta={`${record.kind} · ${record.status}`}
              onClick={(event) => onOpen({ view: "appeal", item: record }, event.currentTarget)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

function NoticeSection({ role, onOpen }) {
  const settings = useAppSettings()
  const notices = noticesEnabled(settings) ? managementNotices(role).filter(({ kind }) =>
    (kind !== "审核提醒" || settings.newReview !== false) &&
    (kind !== "审核结果" || settings.reviewResults !== false)) : []
  const lowCapacity = role === "organizer" && settings.capacity && noticesEnabled(settings)
    ? organizerActivities.filter(({ status, registration }) => status === "approved" &&
        registration.capacity - registration.registeredCount <= Math.ceil(registration.capacity * .1))
    : []
  return (
    <section className="management-section" aria-labelledby="space-notices-title">
      <h2 id="space-notices-title">通知</h2>
      <ul className="management-list">
        {notices.map((record) => (
          <li key={record.id}>
            <RecordLink
              title={record.title}
              meta={<>{record.kind} · <ManagementTime value={record.at} /></>}
              onClick={(event) => onOpen({ view: "notice", item: record }, event.currentTarget)}
            />
          </li>
        ))}
        {lowCapacity.map(({ id, title }) => <li key={id}>名额不足：{title}</li>)}
        {!notices.length && !lowCapacity.length && <li>暂无提醒</li>}
      </ul>
    </section>
  )
}

function SpaceFeedback({ organizer, onOpen }) {
  const title = organizer ? "活动反馈" : "问题反馈复审"
  const records = organizer ? clubFeedback : siteFeedback.filter(({ assignee, status }) =>
    assignee === "reviewer" && status === "复审中")
  const limit = organizer ? 2 : records.length
  const rows = records.map((record) => (
    <li key={record.id}>
      <RecordLink
        title={record.title}
        meta={`${record.target} · ${record.status}`}
        onClick={(event) => onOpen({ view: "feedback", item: record }, event.currentTarget)}
      />
    </li>
  ))
  return (
    <section className="management-section" aria-labelledby="space-feedback-title">
      <h2 id="space-feedback-title">{title}</h2>
      {rows.length ? <ul className="management-list">{rows.slice(0, limit)}</ul> : <p className="management-empty">暂无反馈</p>}
      {rows.length > limit && (
        <details className="management-disclosure">
          <summary>其余 {rows.length - limit} 条反馈</summary>
          <ul className="management-list">{rows.slice(limit)}</ul>
        </details>
      )}
    </section>
  )
}

function SpaceDetail({ selection, organizer, profiles, onClose }) {
  const { view, item } = selection
  let title = item?.title
  let cover
  let body

  switch (view) {
    case "application":
      title = "申请发布活动"
      body = <ActivityApplication />
      break
    case "activity": {
      const appeal = organizer && appealRecords.find(({ activityId }) => activityId === item.id)
      cover = item.coverImage
      body = (
        <ReviewDetails activity={item} organizer={organizer}>
          {appeal && (
            <details className="management-disclosure">
              <summary>查看申诉记录</summary>
              <AppealDetails record={appeal} organizer />
            </details>
          )}
        </ReviewDetails>
      )
      break
    }
    case "credit":
      title = activitiesById.get(item.activityId).title
      body = <CreditDetails record={item} organizer={organizer} profiles={profiles} />
      break
    case "roster":
      title = "填写出勤名单"
      body = <RosterEditor activity={item} profiles={profiles} />
      break
    case "appeal":
      title = activitiesById.get(item.activityId).title
      body = <AppealDetails record={item} organizer={organizer} />
      break
    case "notice":
      body = (
        <>
          <DetailFacts entries={[["通知类型", item.kind], ["发布时间", <ManagementTime value={item.at} />]]} />
          <p>{item.body}</p>
        </>
      )
      break
    case "feedback": {
      const assignee = organizer ? undefined : profiles.reviewer.profile.displayName
      body = (
        <>
          <FeedbackDetails record={item} assigneeName={assignee} />
          {item.status !== "已处理" && (
            <section className="management-detail-section">
              <h3>{organizer ? "回复反馈" : "独立复审"}</h3>
              <PreviewForm>
                <label>{organizer ? "处理回复" : "复审意见"}<textarea rows={3} required /></label>
                <div className="management-actions">
                  <button className="discover-primary" type="submit" disabled>
                    {organizer ? "保存回复" : "提交复审意见"}
                  </button>
                </div>
              </PreviewForm>
            </section>
          )}
        </>
      )
      break
    }
  }

  return <ManagementDialog title={title} cover={cover} onClose={onClose}>{body}</ManagementDialog>
}

export function ManagementSpace({ role, profiles }) {
  const organizer = role === "organizer"
  const [detail, openDetail, closeDetail] = useDetailSelection()
  return (
    <main className="home inset-section management-page" aria-labelledby="management-space-title">
      <header className="discover-heading">
        <h1 id="management-space-title">{organizer ? "我的社团" : "活动审核"}</h1>
      </header>
      {organizer && (
        <div className="management-club">
          <div className="management-club-identity">
            <Portrait file={organizerClub.portrait} />
            <div className="management-row-copy">
              <strong>{organizerClub.name}</strong>
              <span className="management-meta">管理者 · {profiles.organizer.profile.displayName}</span>
            </div>
          </div>
          <button
            className="discover-primary management-create"
            type="button"
            onClick={(event) => openDetail({ view: "application" }, event.currentTarget)}
          >
            <Plus size={19} aria-hidden="true" />申请发布活动
          </button>
        </div>
      )}
      <ActivityQueue organizer={organizer} onOpen={openDetail} />
      <CreditSection organizer={organizer} onOpen={openDetail} />
      {organizer ? <SpaceFeedback organizer onOpen={openDetail} /> : <AppealsSection onOpen={openDetail} />}
      <NoticeSection role={role} onOpen={openDetail} />
      {!organizer && <SpaceFeedback onOpen={openDetail} />}
      {detail && <SpaceDetail selection={detail} organizer={organizer} profiles={profiles} onClose={closeDetail} />}
    </main>
  )
}
