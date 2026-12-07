import { noticesEnabled, useAppSettings } from "./app-settings.js"
import { demoId, readDemoAttachment } from "./demo-workflows.js"
import { BookOpen, Plus } from "lucide-react"
import { useState } from "react"
import { ActivityApplication, ReviewDetails } from "./activity-review.jsx"
import { Portrait } from "./components.jsx"
import { useDetailSelection } from "./detail-dialog.jsx"
import { EventCard } from "./event-card.jsx"
import {
  managementNotices, organizerClub, reviewLabels,
} from "./management-data.js"
import {
  DetailFacts, FeedbackDetails, ManagementDialog, ManagementTime, PreviewForm, RecordLink,
} from "./management-ui.jsx"
import { profileAccounts } from "./profile-data.js"

const organizerStatuses = ["draft", "pending", "approved", "rejected"]
const teacherStatuses = ["pending", "returned", "approved", "rejected"]

function ActivityQueue({ organizer, workflows, onOpen }) {
  const { reviewSort } = useAppSettings()
  const [filter, setFilter] = useState(organizer ? "draft" : "pending")
  const options = organizer ? organizerStatuses : teacherStatuses
  const source = organizer ? workflows.activities.filter(({ clubId }) => clubId === organizerClub.id) : workflows.activities
  const groups = Object.fromEntries(options.map((status) => [status, source.filter((activity) =>
    activity.status === status || (organizer && status === "draft" && activity.status === "returned"),
  )]))
  const records = groups[filter]
  if (!organizer) records.sort((left, right) => reviewSort === "soonest"
    ? (left.schedule.startsAt ?? "").localeCompare(right.schedule.startsAt ?? "")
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

function CreditSection({ organizer, workflows, onOpen }) {
  const [selected, setSelected] = useState("")
  const now = Date.now()
  const available = workflows.activities.filter((activity) =>
    activity.clubId === organizerClub.id && activity.status === "approved" &&
    Date.parse(activity.schedule.endsAt) <= now &&
    !workflows.credits.some((record) => record.activityId === activity.id && record.status !== "待修改"),
  )
  const selectedActivity = available.find(({ id }) => id === selected)
  return (
    <section className="management-section" aria-labelledby="space-credit-title">
      <details className="management-disclosure"><summary id="space-credit-title">活动完成与学时确认</summary>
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
        {workflows.credits.map((record) => (
          <li key={record.activityId}>
            <RecordLink
              title={workflows.activities.find(({ id }) => id === record.activityId)?.title ?? "活动"}
              meta={`学时申请 · ${record.status}`}
              onClick={(event) => onOpen({ view: "credit", item: record }, event.currentTarget)}
            />
          </li>
        ))}
      </ul>
      </details>
    </section>
  )
}

function CreditDetails({ record, organizer, profiles, onSave }) {
  return (
    <>
      <DetailFacts entries={[["申请状态", record.status], ["退回理由", record.reason || "—"]]} />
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
          <PreviewForm onSave={(form, status) => {
            const reason = form.get("reason").trim()
            if (status === "待修改" && !reason) {
              window.alert("请填写退回理由。")
              return
            }
            onSave({ ...record, status, reason })
          }}>
            <label>退回理由<textarea name="reason" rows={3} maxLength={300} /></label>
            <div className="management-actions">
              <button className="discover-primary" type="submit" value="待修改">退回修改</button>
              <button className="discover-primary" type="submit" value="已确认">确认学时</button>
            </div>
          </PreviewForm>
        </section>
      )}
    </>
  )
}

function AttendanceFields({ id, name, schoolId, maxHours, existing, email }) {
  const [attendance, setAttendance] = useState(existing ? existing.attended ? "present" : "absent" : "")
  return (
    <fieldset className="management-roster-entry">
      <legend>{name} · {schoolId}</legend>
      {email && <p>校园邮箱：{email}</p>}
      <div className="management-field-grid">
        <label>出勤
          <select name={`attendance-${id}`} value={attendance} onChange={(event) => setAttendance(event.target.value)}>
            <option value="">不计入</option>
            <option value="present">出勤</option>
            <option value="absent">缺勤</option>
          </select>
        </label>
        <label>拟认定学时
          <input name={`hours-${id}`} type="number" required min={0} max={maxHours} step={0.5} defaultValue={existing?.hours ?? maxHours} disabled={attendance !== "present"} />
        </label>
      </div>
    </fieldset>
  )
}

function RosterEditor({ activity, profiles, record, onSave }) {
  return (
    <>
      <DetailFacts entries={[["已结束活动", activity.title], ["活动学时", activity.creditHours]]} />
      <PreviewForm onSave={(form) => {
        const roster = ["student", "organizer"].filter((id) => form.get(`attendance-${id}`)).map((accountId) => {
          const attended = form.get(`attendance-${accountId}`) === "present"
          return { accountId, attended, hours: attended ? Number(form.get(`hours-${accountId}`)) : 0 }
        })
        if (!roster.length) {
          window.alert("至少登记一位参与者的出勤情况。")
          return
        }
        onSave({ activityId: activity.id, roster, status: "待确认", reason: "" })
      }}>
        {["student", "organizer"].map((id) => (
          <AttendanceFields
            key={id}
            id={id}
            existing={record?.roster.find(({ accountId }) => accountId === id)}
            name={profiles[id].profile.displayName}
            email={profiles[id].settings.shareContact ? profiles[id].profile.email : undefined}
            schoolId={profileAccounts[id].username}
            maxHours={activity.creditHours}
          />
        ))}
        <div className="management-actions">
          <button className="discover-primary" type="submit">提交学时确认</button>
        </div>
      </PreviewForm>
    </>
  )
}

function AppealDetails({ record, organizer, activity, onSave, onDecision }) {
  return (
    <>
      <DetailFacts entries={[
        ["申诉类型", record.kind],
        ["处理状态", record.status],
        ["提交时间", <ManagementTime value={record.at} />],
      ]} />
      <section><h3>申诉理由</h3><p>{record.reason}</p></section>
      <section><h3>原审核意见</h3><p>{activity.reason}</p></section>
      <section><h3>证明材料</h3><p>{record.materialUrl ? <a href={record.materialUrl} download={record.material}>{record.material}</a> : record.material || "暂无附件"}</p></section>
      {record.decision && <section><h3>复审结果</h3><p>{record.decision}</p></section>}
      {["复审中", "待分派"].includes(record.status) && <section className="management-detail-section">
        <h3>{organizer ? "补充材料" : "分派独立复审"}</h3>
        {organizer ? (
          <PreviewForm onSave={async (form) => {
            const file = form.get("material")
            if (!file?.size) return
            if (file.size > 512 * 1024 || !(file.type === "application/pdf" || file.type.startsWith("image/"))) {
              window.alert("请选择不超过 512 KB 的 PDF 或图片。")
              return
            }
            try {
              onSave({ ...record, material: file.name, materialUrl: await readDemoAttachment(file) })
            } catch {
              window.alert("无法读取附件，请重新选择。")
            }
          }}>
            <label>补充证明材料（PDF 或图片，最大 512 KB）<input name="material" type="file" accept=".pdf,image/*" required /></label>
            <div className="management-actions">
              <button className="discover-primary" type="button" onClick={() => onSave({ ...record, status: "已撤回" })}>撤回申诉</button>
              <button className="discover-primary" type="submit">上传补充材料</button>
            </div>
          </PreviewForm>
        ) : record.status === "待分派" ? (
          <PreviewForm onSave={(form) => onSave({ ...record, status: "复审中", assignee: form.get("assignee") })}>
            <label>独立复审教师
              <select name="assignee" required defaultValue="">
                <option value="">请选择</option>
                <option>复审教师 B</option>
                <option>复审教师 C</option>
              </select>
            </label>
            <div className="management-actions">
              <button className="discover-primary" type="submit">确认分派</button>
            </div>
          </PreviewForm>
        ) : (
          <PreviewForm onSave={(form, status) => onDecision(record, status, form.get("decision").trim())}>
            <p>已分派给 {record.assignee}，可在此代录演示复审结果。</p>
            <label>复审意见<textarea name="decision" required rows={3} /></label>
            <div className="management-actions">
              <button className="discover-primary" type="submit" value="申诉通过">通过并退回修改</button>
              <button className="discover-primary" type="submit" value="维持驳回">维持驳回</button>
            </div>
          </PreviewForm>
        )}
      </section>}
    </>
  )
}

function AppealsSection({ onOpen, workflows }) {
  return (
    <section className="management-section" aria-labelledby="space-appeals-title">
      <h2 id="space-appeals-title">申诉</h2>
      <ul className="management-list">
        {workflows.appeals.map((record) => (
          <li key={record.activityId}>
            <RecordLink
              title={workflows.activities.find(({ id }) => id === record.activityId)?.title ?? "活动"}
              meta={`${record.kind} · ${record.status}`}
              onClick={(event) => onOpen({ view: "appeal", item: record }, event.currentTarget)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

function NoticeSection({ role, onOpen, workflows }) {
  const settings = useAppSettings()
  const enabled = noticesEnabled(settings)
  const notices = enabled ? managementNotices(role, workflows.messages).filter(({ kind }) =>
    (kind !== "审核提醒" || settings.newReview !== false) &&
    (kind !== "审核结果" || settings.reviewResults !== false)) : []
  const capacity = role === "organizer" && settings.capacity && enabled
    ? workflows.activities.filter(({ status, registration }) => status === "approved" &&
      registration.capacity - registration.registeredCount <= Math.ceil(registration.capacity * .1)) : []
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
        {capacity.map(({ id, title }) => <li key={id}>名额不足：{title}</li>)}
        {!notices.length && !capacity.length && <li>暂无提醒</li>}
      </ul>
    </section>
  )
}

function SpaceFeedback({ organizer, onOpen, workflows }) {
  const title = organizer ? "活动反馈" : "问题反馈复审"
  const records = organizer ? workflows.clubFeedback : workflows.siteFeedback.filter(({ assignee, status }) =>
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

function SpaceDetail({ selection, organizer, profiles, workflows, onClose }) {
  const { view, item } = selection
  let title = item?.title
  let cover
  let body
  function save(collection, record, key) {
    workflows.save(collection, record, key)
    onClose()
  }
  function saveActivity(record) {
    save("activities", record)
    if (!organizer) {
      workflows.save("messages", { id: demoId(), active: true, audiences: ["organizer"], kind: "审核结果",
        title: `${item.title} · ${reviewLabels[record.status]}`, body: record.reason || "活动已获批准并发布。",
        at: new Date().toISOString() })
    }
  }
  const saveAppeal = (record) => save("appeals", record, "activityId")
  const saveCredit = (record) => save("credits", record, "activityId")

  switch (view) {
    case "application":
      title = "申请发布活动"
      body = <ActivityApplication onSave={saveActivity} />
      break
    case "activity": {
      const appeal = organizer && workflows.appeals.find(({ activityId }) => activityId === item.id)
      cover = item.coverImage
      body = (
        <ReviewDetails activity={item} organizer={organizer} onSave={saveActivity}>
          {appeal && (
            <details className="management-disclosure">
              <summary>查看申诉记录</summary>
              <AppealDetails record={appeal} activity={item} organizer onSave={saveAppeal} />
            </details>
          )}
          {organizer && item.status === "rejected" && (!appeal || appeal.status === "已撤回") && (
            <PreviewForm onSave={(form) => saveAppeal({ activityId: item.id, kind: "活动驳回申诉",
              status: "待分派", reason: form.get("reason").trim(), at: new Date().toISOString() })}>
              <label>申诉理由<textarea name="reason" required rows={3} /></label>
              <button className="discover-primary" type="submit">提交申诉</button>
            </PreviewForm>
          )}
        </ReviewDetails>
      )
      break
    }
    case "credit":
      title = workflows.activities.find(({ id }) => id === item.activityId)?.title ?? "活动"
      body = <CreditDetails record={item} organizer={organizer} profiles={profiles} onSave={saveCredit} />
      break
    case "roster":
      title = "填写出勤名单"
      body = <RosterEditor activity={item} profiles={profiles} record={workflows.credits.find(({ activityId }) => activityId === item.id)} onSave={saveCredit} />
      break
    case "appeal":
      title = workflows.activities.find(({ id }) => id === item.activityId)?.title ?? "活动"
      body = <AppealDetails record={item} organizer={organizer}
        activity={workflows.activities.find(({ id }) => id === item.activityId)} onSave={saveAppeal}
        onDecision={(record, status, decision) => {
          if (!decision) return
          if (status === "申诉通过") {
            const activity = workflows.activities.find(({ id }) => id === item.activityId)
            workflows.save("activities", { id: activity.id, status: "returned", reason: decision,
              history: [...activity.history, { status: "returned", at: new Date().toISOString() }] })
          }
          saveAppeal({ ...record, status, decision })
        }} />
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
              <PreviewForm onSave={(form) => {
                const decision = form.get("decision").trim()
                if (decision) save(organizer ? "clubFeedback" : "siteFeedback", { id: item.id, decision, status: "已处理" })
              }}>
                <label>{organizer ? "处理回复" : "复审意见"}<textarea name="decision" rows={3} required /></label>
                <div className="management-actions">
                  <button className="discover-primary" type="submit">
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

export function ManagementSpace({ role, profiles, workflows }) {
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
      <ActivityQueue workflows={workflows} organizer={organizer} onOpen={openDetail} />
      <CreditSection workflows={workflows} organizer={organizer} onOpen={openDetail} />
      {organizer ? <SpaceFeedback workflows={workflows} organizer onOpen={openDetail} /> : <AppealsSection workflows={workflows} onOpen={openDetail} />}
      <NoticeSection workflows={workflows} role={role} onOpen={openDetail} />
      {!organizer && <SpaceFeedback workflows={workflows} onOpen={openDetail} />}
      {detail && <SpaceDetail workflows={workflows} selection={detail} organizer={organizer} profiles={profiles} onClose={closeDetail} />}
    </main>
  )
}
