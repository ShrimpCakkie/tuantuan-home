import { EventTime } from "./components.jsx"
import { useAppSettings } from "./app-settings.js"
import { categories } from "./discover-data.js"
import { organizerClub, reviewLabels } from "./management-data.js"
import { DetailFacts, ManagementTime, PreviewForm } from "./management-ui.jsx"

export function ActivityApplication({ activity }) {
  const { checklist } = useAppSettings()
  const { startsAt, endsAt } = activity?.schedule ?? {}
  const { opensAt, closesAt, capacity } = activity?.registration ?? {}
  return (
    <PreviewForm>
      <label>活动标题<input required defaultValue={activity?.title} /></label>
      <label>主办社团<input required defaultValue={activity?.department ?? organizerClub.name} /></label>
      <label>活动地点<input required defaultValue={activity?.venue} /></label>
      <label>活动类别
        <select required defaultValue={activity?.category ?? ""}>
          <option value="">请选择类别</option>
          {categories.map((category) => <option key={category}>{category}</option>)}
        </select>
      </label>
      <label>活动日期<input type="date" required defaultValue={startsAt?.slice(0, 10)} /></label>
      <div className="management-field-grid">
        <label>开始时间<input type="time" required defaultValue={startsAt?.slice(11, 16)} /></label>
        <label>结束时间<input type="time" required defaultValue={endsAt?.slice(11, 16)} /></label>
      </div>
      <label>报名开始<input type="date" defaultValue={opensAt?.slice(0, 10)} /></label>
      <label>报名截止<input type="date" required defaultValue={closesAt?.slice(0, 10)} /></label>
      <label>参与要求<input required defaultValue={activity?.requirements} /></label>
      <div className="management-field-grid">
        <label>活动容量<input type="number" min={1} required defaultValue={capacity} /></label>
        <label>学时<input type="number" min={0} step={0.5} required defaultValue={activity?.creditHours} /></label>
      </div>
      <label>活动海报（可选）<input type="file" accept=".jpg,.jpeg,.png,.webp,.gif,.avif" /></label>
      <label>活动介绍<textarea rows={3} required defaultValue={activity?.summary} /></label>
      {checklist && <label>无障碍信息（字幕、文字稿、手语、场地）<textarea rows={2} defaultValue={activity?.accessibility?.details} /></label>}
      <label>风险等级
        <select defaultValue={activity?.risk ?? "低"}><option>低</option><option>中</option><option>高</option></select>
      </label>
      <label>风险描述<textarea rows={2} defaultValue={activity?.riskDescription} /></label>
      <label>安全预案<textarea rows={2} defaultValue={activity?.safetyPlan} /></label>
      <label>紧急联系人<input defaultValue={activity?.emergencyContact} /></label>
      <div className="management-actions">
        {(!activity || activity.status === "draft" || activity.status === "returned") && (
          <button className="discover-primary" type="submit" disabled>保存草稿</button>
        )}
        <button className="discover-primary" type="submit" disabled>提交审核</button>
      </div>
    </PreviewForm>
  )
}

function ReviewDecision({ activity }) {
  const { accessReview } = useAppSettings()
  return (
    <section className="management-detail-section">
      <h3>审核处理</h3>
      <PreviewForm>
        {accessReview && <label className="management-check"><input type="checkbox" />已检查字幕、文字资料与参与便利措施</label>}
        {activity.risk === "高" && (
          <label className="management-check"><input type="checkbox" />已审核风险与安全预案</label>
        )}
        <label>审核意见<textarea rows={3} maxLength={600} placeholder="退回修改或驳回时填写理由" /></label>
        <div className="management-actions">
          <button className="discover-primary" type="submit" disabled>退回修改</button>
          <button className="discover-primary" type="submit" disabled>正式驳回</button>
          <button className="discover-primary" type="submit" disabled>批准并发布</button>
        </div>
      </PreviewForm>
    </section>
  )
}

export function ReviewDetails({ activity, organizer, children }) {
  const { department, category, schedule, venue, requirements, registration, creditHours, status, history } = activity
  const statusLabel = organizer && status === "returned" ? "草稿 · 待修改" : reviewLabels[status]
  return (
    <>
      <DetailFacts entries={[
        ["审核状态", statusLabel],
        ["主办社团", department],
        ["活动类别", category],
        ["活动时间", <EventTime schedule={schedule} showDate />],
        ["活动地点", venue],
        ["参与要求", requirements],
        ["容量", registration.capacity],
        ["报名开始", <ManagementTime value={registration.opensAt} />],
        ["报名截止", <ManagementTime value={registration.closesAt} />],
        ["学时", creditHours],
      ]} />
      <section><h3>活动介绍</h3><p>{activity.summary}</p></section>
      <section>
        <h3>风险与安全预案</h3>
        <p>风险等级 · {activity.risk}</p>
        {activity.riskDescription && <p>{activity.riskDescription}</p>}
        <p>{activity.safetyPlan || "暂无安全预案"}</p>
        {activity.emergencyContact && <p>紧急联系人 · {activity.emergencyContact}</p>}
      </section>
      <section className="management-detail-section">
        <h3>提交与审核历史</h3>
        <ul className="management-list">
          {[...history].reverse().map(({ status: step, at }) => (
            <li className="management-record management-row-copy" key={at}>
              <strong>{reviewLabels[step]}</strong>
              <span className="management-meta"><ManagementTime value={at} /></span>
            </li>
          ))}
        </ul>
      </section>
      {activity.reason && <section><h3>审核意见</h3><p>{activity.reason}</p></section>}
      {!organizer && status === "pending" && <ReviewDecision activity={activity} />}
      {organizer && status !== "rejected" && (
        <details className="management-disclosure">
          <summary>调整活动</summary>
          <ActivityApplication activity={activity} />
        </details>
      )}
      {children}
    </>
  )
}
