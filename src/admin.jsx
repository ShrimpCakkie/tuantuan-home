import { useLanguage } from "./language.jsx"
import { Download } from "lucide-react"
import { useState } from "react"
import { demoId } from "./demo-workflows.js"
import { EventTime } from "./components.jsx"
import { noticesEnabled, useAppSettings } from "./app-settings.js"
import { useDetailSelection } from "./detail-dialog.jsx"
import { DiscoverSearch } from "./discover-controls.jsx"
import { remainingSeats } from "./home-data.js"
import {
  exportEventPreviews, feedbackStates, feedbackTypes, managementAccounts, managementRoles, messageAudiences,
  messageTypes,
} from "./management-data.js"
import {
  DetailFacts, FeedbackDetails, ManagementDialog, ManagementTime, PreviewChoices, PreviewForm, RecordLink,
} from "./management-ui.jsx"

function MessageForm({ record, onSave }) {
  return (
    <PreviewForm onSave={(form, _, element) => {
      const audiences = form.getAll("choices")
      const title = form.get("title").trim()
      const body = form.get("body").trim()
      if (!title || !body || !audiences.length) {
        window.alert("请填写标题和正文，并至少选择一个发布范围。")
        return
      }
      onSave({ id: record?.id ?? demoId(), title, body, audiences, kind: form.get("kind"),
        at: record?.at ?? new Date().toISOString(), active: record?.active ?? true })
      if (!record) element.reset()
    }}>
      <label>消息标题<input name="title" maxLength={80} required defaultValue={record?.title} /></label>
      <label>消息正文<textarea name="body" rows={3} maxLength={3000} required defaultValue={record?.body} /></label>
      <PreviewChoices
        legend="发布范围"
        options={messageAudiences}
        initial={record?.audiences ?? ["all"]}
        exclusive={["all"]}
      />
      <label>消息类型
        <select name="kind" defaultValue={record?.kind ?? "公告"}>
          {messageTypes.map((kind) => <option key={kind}>{kind}</option>)}
        </select>
      </label>
      <div className="management-actions">
        <button className="discover-primary" type="submit">{record ? "保存编辑" : "发布消息"}</button>
      </div>
    </PreviewForm>
  )
}

const audienceText = (record) => record.audiences.map((value) => messageAudiences[value]).join("、")
const messageStatus = (record) => record.active ? "已发布" : "已撤回"

function AdminMessages({ workflows }) {
  const [filter, setFilter] = useState("已发布")
  const [detail, openDetail, closeDetail] = useDetailSelection()
  const records = workflows.messages.filter((record) => !filter || messageStatus(record) === filter)

  return (
    <>
      <section className="management-section" aria-labelledby="publish-message-title">
        <h2 id="publish-message-title">发布消息</h2>
        <MessageForm onSave={(record) => { workflows.save("messages", record); setFilter("已发布") }} />
      </section>
      <section className="management-section" aria-labelledby="message-records-title">
        <div className="management-section-heading">
          <h2 id="message-records-title">发布记录</h2>
          <label className="management-inline-filter">消息状态
            <select value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="">全部</option>
              <option>已发布</option>
              <option>已撤回</option>
            </select>
          </label>
        </div>
        {records.length ? (
          <ul className="management-list">
            {records.map((record) => (
              <li key={record.id}>
                <RecordLink
                  title={record.title}
                  meta={<>{record.kind} · {audienceText(record)} · {messageStatus(record)}<br /><ManagementTime value={record.at} /></>}
                  description={record.body}
                  onClick={(event) => openDetail(record, event.currentTarget)}
                />
              </li>
            ))}
          </ul>
        ) : <p className="management-empty" role="status">暂无此状态的消息</p>}
      </section>
      {detail && (
        <ManagementDialog title={detail.title} onClose={closeDetail}>
          <DetailFacts entries={[
            ["消息类型", detail.kind],
            ["发布范围", audienceText(detail)],
            ["消息状态", messageStatus(detail)],
            ["发布时间", <ManagementTime value={detail.at} />],
          ]} />
          <section><h3>消息正文</h3><p>{detail.body}</p></section>
          <details className="management-disclosure">
            <summary>编辑消息</summary>
            <MessageForm record={detail} onSave={(record) => { workflows.save("messages", record); closeDetail() }} />
          </details>
          {detail.active && (
            <div className="management-actions">
              <button className="discover-primary" type="button" onClick={() => { workflows.save("messages", { id: detail.id, active: false }); closeDetail() }}>撤回消息</button>
            </div>
          )}
        </ManagementDialog>
      )}
    </>
  )
}

const accountRoleText = (account) => account.roles.map((role) => managementRoles[role]).join("、")
const accountStatus = (account) => account.active ? "正常" : "已停用"

function AccountSummary({ account }) {
  return (
    <div className="management-row-copy">
      <strong>{account.name}</strong>
      <span className="management-meta">{account.schoolId} · {accountRoleText(account)} · {accountStatus(account)}</span>
      <span className="management-meta">{[account.department, account.campus, account.affiliation].filter(Boolean).join(" · ")}</span>
    </div>
  )
}

function AdminAccounts({ profiles, workflows }) {
  const settings = useAppSettings()
  const auditPeriod = Number(settings.auditPeriod ?? 7)
  const cutoff = Date.now() - auditPeriod * 86_400_000
  const changes = workflows.accounts.filter(({ updatedAt }) => Date.parse(updatedAt) >= cutoff)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const [query, setQuery] = useState("")
  const [roleFilter, setRoleFilter] = useState("")
  const [detail, openDetail, closeDetail] = useDetailSelection()
  const term = query.trim().toLocaleLowerCase("zh-CN")
  const records = managementAccounts(profiles, workflows.accounts).filter((account) =>
    (!roleFilter || account.roles.includes(roleFilter)) &&
    [account.name, account.schoolId, account.department, account.campus, account.affiliation]
      .some((field) => field.toLocaleLowerCase("zh-CN").includes(term)),
  )

  return (
    <>
      <DiscoverSearch
        query={query}
        onChange={setQuery}
        label="搜索账号"
        placeholder="搜索姓名、学校 ID、学院或校区"
      />
      <section className="management-section" aria-labelledby="account-records-title">
        <div className="management-section-heading">
          <h2 id="account-records-title">账号列表</h2>
          <label className="management-inline-filter">角色筛选
            <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
              <option value="">全部角色</option>
              {Object.entries(managementRoles).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
            </select>
          </label>
        </div>
        {records.length ? (
          <ul className="management-list">
            {records.map((account) => (
              <li className="management-record management-account-row" key={account.id}>
                <AccountSummary account={account} />
                <div className="management-actions">
                  <button
                    className="management-text-action"
                    type="button"
                    aria-label={`更改权限：${account.name}`}
                    onClick={(event) => openDetail(account, event.currentTarget)}
                  >更改权限</button>
                  <button className="management-text-action" type="button" disabled={account.id === "admin"}
                    onClick={() => workflows.save("accounts", { id: account.id, active: !account.active })}>
                    {account.active ? "停用" : "恢复访问"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="management-empty" role="status">暂无匹配账号</p>}
      </section>
      <section className="management-section">
        <h2>账号变更 · 最近 {auditPeriod} 天</h2>
        {settings.accountChanges && changes.length > 0 && noticesEnabled(settings) &&
          <p role="status">此范围内有 {changes.length} 个账号发生变更。</p>}
        {changes.length ? <ul className="management-list">
          {changes.map(({ id, updatedAt }) => <li className="management-record" key={id}>
            {profiles[id]?.profile.displayName ?? id} · <ManagementTime value={updatedAt} />
          </li>)}
        </ul> : <p>暂无账号变更</p>}
      </section>
      {detail && (
        <ManagementDialog title={`分配角色 · ${detail.name}`} onClose={closeDetail}>
          <DetailFacts entries={[
            ["学校 ID", detail.schoolId],
            ["当前角色", accountRoleText(detail)],
            ["账号状态", accountStatus(detail)],
          ]} />
          <PreviewForm onSave={(form) => {
            const roles = form.getAll("choices")
            if (!roles.length || (detail.id === "admin" && !roles.includes("admin"))) {
              window.alert("请选择角色，当前网站管理员必须保留网站管理权限。")
              return
            }
            workflows.save("accounts", { id: detail.id, roles })
            closeDetail()
          }}>
            <PreviewChoices
              legend="分配角色"
              options={managementRoles}
              initial={detail.roles}
              exclusive={["reviewer", "admin"]}
            />
            <p className="management-meta">学生和社团管理可兼任。教师和网站管理须单独分配。</p>
            <div className="management-actions">
              <button className="discover-primary" type="submit">保存权限</button>
            </div>
          </PreviewForm>
        </ManagementDialog>
      )}
    </>
  )
}

export function FeedbackRegistration({ onSave }) {
  return (
    <PreviewForm onSave={(form, _, element) => {
      onSave({ id: demoId(), title: form.get("title"), kind: form.get("kind"), target: form.get("target"),
        body: form.get("body"), evidence: form.get("evidence"), private: form.has("private"), status: "待处理" })
      element.reset()
    }}>
      <label>反馈标题<input name="title" required /></label>
      <label>类型<select name="kind">{feedbackTypes.map((kind) => <option key={kind}>{kind}</option>)}</select></label>
      <label>涉及的网站页面或功能<input name="target" required /></label>
      <label>问题说明<textarea name="body" rows={3} required /></label>
      <label>证据说明或链接<textarea name="evidence" rows={2} /></label>
      <label className="management-check"><input name="private" type="checkbox" defaultChecked />私密处理</label>
      <div className="management-actions">
        <button className="discover-primary" type="submit">提交问题反馈</button>
      </div>
    </PreviewForm>
  )
}

function AdminFeedback({ profiles, workflows }) {
  const [detail, openDetail, closeDetail] = useDetailSelection()
  const reviewerName = profiles.reviewer.profile.displayName
  return (
    <>
      <details className="management-disclosure management-section">
        <summary>登记网站问题</summary>
        <FeedbackRegistration onSave={(record) => workflows.save("siteFeedback", record)} />
      </details>
      <section className="management-section" aria-labelledby="site-feedback-title">
        <h2 id="site-feedback-title">反馈记录</h2>
        <ul className="management-list">
          {workflows.siteFeedback.map((record) => (
            <li key={record.id}>
              <RecordLink
                title={record.title}
                meta={`${record.target} · ${record.status}${record.private ? " · 私密" : ""}`}
                description={record.decision || "暂无处理意见"}
                onClick={(event) => openDetail(record, event.currentTarget)}
              />
            </li>
          ))}
        </ul>
      </section>
      {detail && (
        <ManagementDialog title={detail.title} onClose={closeDetail}>
          <FeedbackDetails record={detail} assigneeName={detail.assignee ? reviewerName : "未分派"} />
          <section className="management-detail-section">
            <h3>处理反馈</h3>
            <PreviewForm onSave={(form) => {
              const status = form.get("status")
              workflows.save("siteFeedback", { id: detail.id, status, decision: form.get("decision"),
                assignee: status === "复审中" ? "reviewer" : form.get("assignee") })
              closeDetail()
            }}>
              <label>处理状态
                <select name="status" defaultValue={detail.status}>
                  {feedbackStates.map((status) => <option key={status} value={status}>{status === "复审中" ? "送独立复审" : status}</option>)}
                </select>
              </label>
              <label>复审人
                <select name="assignee" defaultValue={detail.assignee ?? ""}>
                  <option value="">未分派</option>
                  <option value="reviewer">{reviewerName}</option>
                </select>
              </label>
              <label>处理意见<textarea name="decision" rows={3} defaultValue={detail.decision} /></label>
              <div className="management-actions">
                <button className="discover-primary" type="submit">保存处理结果</button>
              </div>
            </PreviewForm>
          </section>
        </ManagementDialog>
      )}
    </>
  )
}

function downloadCsv(filename, records) {
  function cell(value) {
    let text = String(value ?? "")
    if (typeof value === "string" && (/^[\s]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text))) text = "'" + text
    return '"' + text.replaceAll('"', '""') + '"'
  }
  const content = records.map((record) => record.map(cell).join(",")).join("\r\n")
  const url = URL.createObjectURL(new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function ExportPreview({ title, downloadLabel, rows, onDownload }) {
  const limit = 3
  const remaining = rows.length - limit
  return (
    <section className="management-section" aria-label={title}>
      <div className="management-section-heading">
        <h2>{title}</h2>
        <button className="discover-primary management-download" type="button" onClick={onDownload}>
          <Download size={15} aria-hidden="true" />{downloadLabel}
        </button>
      </div>
      <p className="management-meta">共 {rows.length} 条</p>
      <ul className="management-list">{rows.slice(0, limit)}</ul>
      {remaining > 0 && (
        <details className="management-disclosure">
          <summary>展开其余 {remaining} 条</summary>
          <ul className="management-list">{rows.slice(limit)}</ul>
        </details>
      )}
    </section>
  )
}

function AdminExports({ profiles, discoverEvents, workflows }) {
  const accounts = managementAccounts(profiles, workflows.accounts)
  const activities = exportEventPreviews(discoverEvents, Date.now(), workflows.activities)
  const accountCsv = accounts.map((account) => [
    account.name, account.schoolId, accountRoleText(account), accountStatus(account),
    account.department, account.campus, account.affiliation,
  ])
  const activityCsv = activities.map(({ event, reviewState, activityState }) => [
    event.title, event.category, event.department, event.schedule.startsAt, event.schedule.endsAt,
    event.venue, reviewState, activityState, event.creditHours, remainingSeats(event),
  ])
  return (
    <>
      <ExportPreview
        title="人员信息"
        downloadLabel="导出人员 CSV"
        onDownload={() => downloadCsv("人员信息.csv", [["姓名", "学工号", "角色", "状态", "单位", "校区", "所属组织"], ...accountCsv])}
        rows={accounts.map((account) => (
          <li className="management-record" key={account.id}><AccountSummary account={account} /></li>
        ))}
      />
      <ExportPreview
        title="活动信息"
        downloadLabel="导出活动 CSV"
        onDownload={() => downloadCsv("活动信息.csv", [["活动", "类别", "主办单位", "开始时间", "结束时间", "地点", "审核状态", "活动状态", "学时", "剩余名额"], ...activityCsv])}
        rows={activities.map(({ event, reviewState, activityState }) => (
          <li className="management-record management-row-copy" key={event.id}>
            <strong>{event.title}</strong>
            <span className="management-meta">{event.category} · {event.department}</span>
            <span className="management-meta">{event.schedule.startsAt ? <EventTime schedule={event.schedule} showDate /> : "日期待填写"}</span>
            <span className="management-meta">{event.venue}</span>
            <span className="management-meta">{reviewState} · {activityState} · {event.creditHours} 学时 · 剩余 {remainingSeats(event)} 席</span>
          </li>
        ))}
      />
    </>
  )
}

const pages = {
  "admin-messages": AdminMessages,
  "admin-accounts": AdminAccounts,
  "admin-feedback": AdminFeedback,
  "admin-exports": AdminExports,
}

export function AdminPage({ tab, profiles, discoverEvents, workflows }) {
  const { t } = useLanguage()
  const Page = pages[tab.id]
  return (
    <main className="home inset-section management-page" aria-labelledby="admin-page-title">
      <header className="discover-heading"><h1 id="admin-page-title">{t(tab.heading)}</h1></header>
      <Page profiles={profiles} discoverEvents={discoverEvents} workflows={workflows} />
    </main>
  )
}
