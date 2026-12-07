import { demoId, readDemoAttachment } from "./demo-workflows.js"
import { DateInput } from "./date-input.jsx"
import { EventTime } from "./components.jsx"
import { useAppSettings } from "./app-settings.js"
import { categories } from "./discover-data.js"
import { organizerClub, reviewLabels } from "./management-data.js"
import { DetailFacts, ManagementTime, PreviewForm } from "./management-ui.jsx"

export function ActivityApplication({ activity, onSave }) {
  const { checklist } = useAppSettings()
  const { startsAt, endsAt } = activity?.schedule ?? {}
  const { opensAt, closesAt, capacity } = activity?.registration ?? {}
  return (
    <PreviewForm onSave={async (form, action) => {
      const day = form.get("day")
      const start = form.get("start")
      const end = form.get("end")
      const opens = form.get("opens")
      const closes = form.get("closes")
      const title = form.get("title").trim()
      if ((action !== "draft" && !title) || (start && end && end <= start) ||
        (opens && closes && opens > closes) || (day && closes && closes > day)) {
        window.alert("请检查活动标题、活动时段和报名日期顺序。")
        return
      }
      const image = form.get("image")
      let coverImage = activity?.coverImage
      if (image?.size) {
        if (!image.type.startsWith("image/") || image.size > 512 * 1024) {
          window.alert("请选择不超过 512 KB 的图片。")
          return
        }
        try {
          const url = await readDemoAttachment(image)
          coverImage = { src: url, alt: title, width: 500, height: 340 }
        } catch {
          window.alert("无法读取海报，请重新选择。")
          return
        }
      }
      const status = action === "draft" ? "draft" : "pending"
      const time = (date, hour) => date && hour ? `${date}T${hour}:00+08:00` : null
      onSave({
        ...activity, id: activity?.id ?? demoId(), clubId: organizerClub.id, title: title || "未命名活动",
        department: form.get("department"), venue: form.get("venue"), category: form.get("category"),
        schedule: { startsAt: time(day, start), endsAt: time(day, end) },
        registration: { ...activity?.registration, opensAt: time(opens, "00:00"), closesAt: time(closes, "23:59"),
          capacity: Number(form.get("capacity")), registeredCount: activity?.registration?.registeredCount ?? 0 },
        requirements: form.get("requirements"), creditHours: Number(form.get("hours")), coverImage,
        summary: form.get("summary"), risk: form.get("risk"), riskDescription: form.get("riskDescription"),
        accessibility: checklist ? {
          details: form.get("accessDetails").trim(), captions: form.get("accessCaptions").trim(),
          transcript: form.get("accessTranscript").trim(),
        } : activity?.accessibility,
        safetyPlan: form.get("safetyPlan"), emergencyContact: form.get("contact"), status,
        history: [...(activity?.history ?? []), { status, at: new Date().toISOString() }],
      })
    }}>
      <label>活动标题<input name="title" required defaultValue={activity?.title} /></label>
      <label>主办社团<input name="department" required defaultValue={activity?.department ?? organizerClub.name} /></label>
      <label>活动地点<input name="venue" required defaultValue={activity?.venue} /></label>
      <label>活动类别
        <select name="category" required defaultValue={activity?.category ?? ""}>
          <option value="">请选择类别</option>
          {categories.map((category) => <option key={category}>{category}</option>)}
        </select>
      </label>
      <label>活动日期<DateInput name="day" required defaultValue={startsAt?.slice(0, 10)} /></label>
      <div className="management-field-grid">
        <label>开始时间<input name="start" type="time" required defaultValue={startsAt?.slice(11, 16)} /></label>
        <label>结束时间<input name="end" type="time" required defaultValue={endsAt?.slice(11, 16)} /></label>
      </div>
      <label>报名开始<DateInput name="opens" defaultValue={opensAt?.slice(0, 10)} /></label>
      <label>报名截止<DateInput name="closes" required defaultValue={closesAt?.slice(0, 10)} /></label>
      <label>参与要求<input name="requirements" required defaultValue={activity?.requirements} /></label>
      <div className="management-field-grid">
        <label>活动容量<input name="capacity" type="number" min={1} required defaultValue={capacity} /></label>
        <label>学时<input name="hours" type="number" min={0} step={0.5} required defaultValue={activity?.creditHours} /></label>
      </div>
      <label>活动海报（可选）<input name="image" type="file" accept="image/*" /></label>
      <label>活动介绍<textarea name="summary" rows={3} required defaultValue={activity?.summary} /></label>
      {checklist && <>
        <label>无障碍参与信息<textarea name="accessDetails" rows={2} maxLength={600} defaultValue={activity?.accessibility?.details} /></label>
        <label>字幕或手语支持<input name="accessCaptions" maxLength={200} defaultValue={activity?.accessibility?.captions} /></label>
        <label>文字资料<input name="accessTranscript" maxLength={200} defaultValue={activity?.accessibility?.transcript} /></label>
      </>}
      <label>风险等级
        <select name="risk" defaultValue={activity?.risk ?? "低"}><option>低</option><option>中</option><option>高</option></select>
      </label>
      <label>风险描述<textarea name="riskDescription" rows={2} defaultValue={activity?.riskDescription} /></label>
      <label>安全预案<textarea name="safetyPlan" rows={2} defaultValue={activity?.safetyPlan} /></label>
      <label>紧急联系人<input name="contact" defaultValue={activity?.emergencyContact} /></label>
      <div className="management-actions">
        {(!activity || activity.status === "draft" || activity.status === "returned") && (
          <button className="discover-primary" type="submit" value="draft" formNoValidate>保存草稿</button>
        )}
        <button className="discover-primary" type="submit" value="pending">提交审核</button>
      </div>
    </PreviewForm>
  )
}

function ReviewDecision({ activity, onSave }) {
  const { accessReview } = useAppSettings()
  return (
    <section className="management-detail-section">
      <h3>审核处理</h3>
      <PreviewForm onSave={(form, status) => {
        const reason = form.get("reason").trim()
        if ((status !== "approved" && !reason) || (status === "approved" && activity.risk === "高" && !form.has("riskChecked"))) {
          window.alert(status === "approved" ? "请先确认已核对风险与安全预案。" : "请填写审核理由。")
          return
        }
        onSave({ id: activity.id, status, reason, history: [...activity.history,
          { status, at: new Date().toISOString(), accessibilityChecked: form.has("accessibilityChecked") }] })
      }}>
        {activity.risk === "高" && (
          <label className="management-check"><input name="riskChecked" type="checkbox" />已审核风险与安全预案</label>
        )}
        {accessReview && <label className="management-check"><input name="accessibilityChecked" type="checkbox" />已核对字幕、文字资料与参与便利措施</label>}
        <label>审核意见<textarea name="reason" rows={3} maxLength={600} placeholder="退回修改或驳回时填写理由" /></label>
        <div className="management-actions">
          <button className="discover-primary" type="submit" value="returned">退回修改</button>
          <button className="discover-primary" type="submit" value="rejected">正式驳回</button>
          <button className="discover-primary" type="submit" value="approved">批准并发布</button>
        </div>
      </PreviewForm>
    </section>
  )
}

export function ReviewDetails({ activity, organizer, children, onSave }) {
  const { department, category, schedule, venue, requirements, registration, creditHours, status, history } = activity
  const statusLabel = organizer && status === "returned" ? "草稿 · 待修改" : reviewLabels[status]
  return (
    <>
      <DetailFacts entries={[
        ["审核状态", statusLabel],
        ["主办社团", department],
        ["活动类别", category],
        ["活动时间", schedule.startsAt ? <EventTime schedule={schedule} showDate /> : "未填写"],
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
      {!organizer && status === "pending" && <ReviewDecision activity={activity} onSave={onSave} />}
      {organizer && ["draft", "returned", "approved"].includes(status) && (
        <details className="management-disclosure">
          <summary>调整活动</summary>
          <ActivityApplication activity={activity} onSave={onSave} />
        </details>
      )}
      {children}
    </>
  )
}
