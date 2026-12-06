import { Download } from "lucide-react"
import { useState } from "react"
import { EventTime } from "./components.jsx"
import { noticesEnabled, useAppSettings } from "./app-settings.js"
import { useDetailSelection } from "./detail-dialog.jsx"
import { DiscoverSearch } from "./discover-controls.jsx"
import { remainingSeats } from "./home-data.js"
import {
  exportEventPreviews, feedbackStates, feedbackTypes, managementAccounts, managementRoles, messageAudiences,
  messageTypes, siteFeedback, siteMessages,
} from "./management-data.js"
import {
  DetailFacts, FeedbackDetails, ManagementDialog, ManagementTime, PreviewChoices, PreviewForm, RecordLink,
} from "./management-ui.jsx"

function MessageForm({ record }) {
  return (
    <PreviewForm>
      <label>消息标题<input maxLength={80} required defaultValue={record?.title} /></label>
      <label>消息正文<textarea rows={3} maxLength={3000} required defaultValue={record?.body} /></label>
      <PreviewChoices
        legend="发布范围"
        options={messageAudiences}
        initial={record?.audiences ?? ["all"]}
        exclusive={["all"]}
      />
      <label>消息类型
        <select defaultValue={record?.kind ?? "公告"}>
          {messageTypes.map((kind) => <option key={kind}>{kind}</option>)}
        </select>
      </label>
      <div className="management-actions">
        <button className="discover-primary" type="submit" disabled>{record ? "保存编辑" : "发布消息"}</button>
      </div>
    </PreviewForm>
  )
}

const audienceText = (record) => record.audiences.map((value) => messageAudiences[value]).join("、")
const messageStatus = (record) => record.active ? "已发布" : "已撤回"

function AdminMessages() {
  const [filter, setFilter] = useState("已发布")
  const [detail, openDetail, closeDetail] = useDetailSelection()
  const records = siteMessages.filter((record) => !filter || messageStatus(record) === filter)

  return (
    <>
      <section className="management-section" aria-labelledby="publish-message-title">
        <h2 id="publish-message-title">发布消息</h2>
        <MessageForm />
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
            <MessageForm record={detail} />
          </details>
          {detail.active && (
            <div className="management-actions">
              <button className="discover-primary" type="button" disabled>撤回消息</button>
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

function AdminAccounts({ profiles }) {
  const settings = useAppSettings()
  const cutoff = Date.now() - Number(settings.auditPeriod ?? 7) * 86_400_000
  const changes = Object.entries(profiles).filter(([, { profileUpdatedAt }]) => Date.parse(profileUpdatedAt) >= cutoff)
    .sort(([, left], [, right]) => right.profileUpdatedAt.localeCompare(left.profileUpdatedAt))
  const [query, setQuery] = useState("")
  const [roleFilter, setRoleFilter] = useState("")
  const [detail, openDetail, closeDetail] = useDetailSelection()
  const term = query.trim().toLocaleLowerCase("zh-CN")
  const records = managementAccounts(profiles).filter((account) =>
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
                  <button className="management-text-action" type="button" disabled>
                    {account.active ? "停用" : "恢复访问"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="management-empty" role="status">暂无匹配账号</p>}
      </section>
      <section className="management-section">
        <h2>账号资料变更 · 最近 {settings.auditPeriod ?? 7} 天</h2>
        {settings.accountChanges && changes.length > 0 && noticesEnabled(settings) &&
          <p className="management-meta" role="status">此范围内有 {changes.length} 个账号更新了资料。</p>}
        {changes.length ? <ul className="management-list">
          {changes.map(([id, record]) => <li className="management-record" key={id}>
            {record.profile.displayName} · <ManagementTime value={record.profileUpdatedAt} />
          </li>)}
        </ul> : <p className="management-meta">暂无资料变更</p>}
      </section>
      {detail && (
        <ManagementDialog title={`分配角色 · ${detail.name}`} onClose={closeDetail}>
          <DetailFacts entries={[
            ["学校 ID", detail.schoolId],
            ["当前角色", accountRoleText(detail)],
            ["账号状态", accountStatus(detail)],
          ]} />
          <PreviewForm>
            <PreviewChoices
              legend="分配角色"
              options={managementRoles}
              initial={detail.roles}
              exclusive={["reviewer", "admin"]}
            />
            <p className="management-meta">学生和社团管理可兼任。教师和网站管理须单独分配。</p>
            <div className="management-actions">
              <button className="discover-primary" type="submit" disabled>保存权限</button>
            </div>
          </PreviewForm>
        </ManagementDialog>
      )}
    </>
  )
}

function FeedbackRegistration() {
  return (
    <PreviewForm>
      <label>反馈标题<input required /></label>
      <label>类型<select>{feedbackTypes.map((kind) => <option key={kind}>{kind}</option>)}</select></label>
      <label>涉及的网站页面或功能<input required /></label>
      <label>问题说明<textarea rows={3} required /></label>
      <label>证据说明或链接<textarea rows={2} /></label>
      <label className="management-check"><input type="checkbox" defaultChecked />私密处理</label>
      <div className="management-actions">
        <button className="discover-primary" type="submit" disabled>登记问题</button>
      </div>
    </PreviewForm>
  )
}

function AdminFeedback({ profiles }) {
  const [detail, openDetail, closeDetail] = useDetailSelection()
  const reviewerName = profiles.reviewer.profile.displayName
  return (
    <>
      <details className="management-disclosure management-section">
        <summary>登记网站问题</summary>
        <FeedbackRegistration />
      </details>
      <section className="management-section" aria-labelledby="site-feedback-title">
        <h2 id="site-feedback-title">反馈记录</h2>
        <ul className="management-list">
          {siteFeedback.map((record) => (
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
            <PreviewForm>
              <label>处理状态
                <select defaultValue={detail.status}>
                  {feedbackStates.map((status) => <option key={status} value={status}>{status === "复审中" ? "送独立复审" : status}</option>)}
                </select>
              </label>
              <label>复审人
                <select defaultValue={detail.assignee ?? ""}>
                  <option value="">未分派</option>
                  <option value="reviewer">{reviewerName}</option>
                </select>
              </label>
              <label>处理意见<textarea rows={3} defaultValue={detail.decision} /></label>
              <div className="management-actions">
                <button className="discover-primary" type="submit" disabled>保存处理结果</button>
              </div>
            </PreviewForm>
          </section>
        </ManagementDialog>
      )}
    </>
  )
}

function ExportPreview({ title, downloadLabel, rows }) {
  const limit = 3
  const remaining = rows.length - limit
  return (
    <section className="management-section" aria-label={title}>
      <div className="management-section-heading">
        <h2>{title}</h2>
        <button className="discover-primary management-download" type="button" disabled>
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

function AdminExports({ profiles, discoverEvents }) {
  return (
    <>
      <ExportPreview
        title="人员信息"
        downloadLabel="导出人员 CSV"
        rows={managementAccounts(profiles).map((account) => (
          <li className="management-record" key={account.id}><AccountSummary account={account} /></li>
        ))}
      />
      <ExportPreview
        title="活动信息"
        downloadLabel="导出活动 CSV"
        rows={exportEventPreviews(discoverEvents).map(({ event, reviewState, activityState }) => (
          <li className="management-record management-row-copy" key={event.id}>
            <strong>{event.title}</strong>
            <span className="management-meta">{event.category} · {event.department}</span>
            <span className="management-meta"><EventTime schedule={event.schedule} showDate /></span>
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

export function AdminPage({ tab, profiles, discoverEvents }) {
  const Page = pages[tab.id]
  return (
    <main className="home inset-section management-page" aria-labelledby="admin-page-title">
      <header className="discover-heading"><h1 id="admin-page-title">{tab.heading}</h1></header>
      <Page profiles={profiles} discoverEvents={discoverEvents} />
    </main>
  )
}
