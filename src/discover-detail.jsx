import { useLayoutEffect, useRef, useState } from "react"
import { useAppSettings } from "./app-settings.js"
import { assetUrl, EventTime } from "./components.jsx"
import { DetailDialog } from "./detail-dialog.jsx"
import { EventTags, FavoriteButton, seatLabel } from "./event-card.jsx"

function EventComments({ comments, onComment }) {
  const [draft, setDraft] = useState("")

  function submitComment(event) {
    event.preventDefault()
    const input = event.currentTarget.elements.comment
    const text = draft.trim()
    if (!text) {
      input.setCustomValidity("请输入评论内容")
      input.reportValidity()
      return
    }
    onComment(text)
    setDraft("")
    input.focus()
  }

  return (
    <section className="discover-comments" aria-labelledby="discover-comments-title">
      <h3 id="discover-comments-title">活动评论</h3>
      <div className="discover-comment-list" aria-live="polite">
        {comments.length ? comments.map((comment, index) => (
          <p className="discover-comment" key={index}>{comment}</p>
        )) : <p>暂无评论，来分享第一条吧。</p>}
      </div>
      <form onSubmit={submitComment}>
        <label htmlFor="discover-comment">写评论</label>
        <textarea
          id="discover-comment"
          name="comment"
          rows={3}
          maxLength={300}
          required
          placeholder="分享你的想法…"
          value={draft}
          onChange={(event) => {
            event.target.setCustomValidity("")
            setDraft(event.target.value)
          }}
        />
        <button className="discover-primary" type="submit">发表评论</button>
      </form>
    </section>
  )
}

export function DiscoverDetail({
  event, saved, registered, status, remaining, comments, onClose, onFavorite, onRegistration, onComment, onFeedback, onAccommodation, feedback, signedIn,
}) {
  const keep = useRef(null)
  const register = useRef(null)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [message, setMessage] = useState("")
  const [feedbackSent, setFeedbackSent] = useState(false)
  const [accommodationSent, setAccommodationSent] = useState(false)

  useLayoutEffect(() => {
    if (confirmCancel) keep.current.focus({ preventScroll: true })
  }, [confirmCancel])

  const { title, schedule, coverImage, venue, department, summary, description, creditNotes } = event
  const { hearingAccess, captions, showAccommodationForm } = useAppSettings()
  const actionLabel = registered ? "取消报名" : remaining === 0 ? "已满" : status === "报名中" ? "报名" : status
  const canSignUp = status === "报名中" && remaining > 0

  function updateRegistration(isRegistered) {
    if (onRegistration(isRegistered)) {
      setMessage(isRegistered ? "已报名（本地演示）" : "已取消报名")
    } else {
      setMessage(signedIn ? "当前报名状态已变化" : "请先登录后报名")
    }
    setConfirmCancel(false)
    register.current.focus({ preventScroll: true })
  }

  return (
    <DetailDialog labelledBy="discover-detail-title" onClose={onClose}>
      <div className="discover-detail-scroll">
        <img
          className="discover-detail-cover"
          src={assetUrl(coverImage.src)}
          width={coverImage.width}
          height={coverImage.height}
          alt={coverImage.alt}
        />
        <div className="discover-detail-body">
          <EventTags event={event} />
          <h2 id="discover-detail-title">{title}</h2>
          <dl className="discover-facts">
            <div><dt>活动时间</dt><dd><EventTime schedule={schedule} showDate /></dd></div>
            <div><dt>活动地点</dt><dd>{venue}</dd></div>
            <div><dt>举办单位</dt><dd>{department}</dd></div>
          </dl>
          <section aria-labelledby="discover-intro-title">
            <h3 id="discover-intro-title">活动介绍</h3>
            <p>{summary}</p>
            {description && description !== summary && <p>{description}</p>}
          </section>
          {creditNotes && (
            <section>
              <h3>学时说明</h3>
              <p>{creditNotes}</p>
            </section>
          )}
          {(hearingAccess || captions) && (
            <section>
              <h3>听障参与信息</h3>
              <p>字幕：{event.accessibility?.captions || "主办方未提供信息"}</p>
              <p>文字资料：{event.accessibility?.transcript || "主办方未提供信息"}</p>
            </section>
          )}
          {showAccommodationForm && registered && onAccommodation && (
            <details>
              <summary>申请参与便利措施</summary>
              <form className="management-form" onSubmit={(submit) => {
                submit.preventDefault()
                const form = submit.currentTarget
                const body = String(new FormData(form).get("support")).trim()
                if (!body) return
                onAccommodation(body)
                form.reset()
                setAccommodationSent(true)
              }}>
                <label>所需支持<textarea name="support" rows={2} maxLength={400} required /></label>
                <button type="submit" className="discover-primary">提交便利措施申请</button>
                {accommodationSent && <p role="status">申请已加入活动反馈记录。</p>}
              </form>
            </details>
          )}
          <EventComments comments={comments} onComment={onComment} />
          {onFeedback && (
            <details className="management-disclosure">
              <summary>活动反馈</summary>
              <form className="management-form" onSubmit={(event) => {
                event.preventDefault()
                const form = event.currentTarget
                const body = new FormData(form).get("feedback").trim()
                if (!body) return
                onFeedback(body)
                form.reset()
                setFeedbackSent(true)
              }}>
                <label>给社团管理者留言<textarea name="feedback" rows={3} required maxLength={500} /></label>
                <button type="submit" className="discover-primary">提交活动反馈</button>
              </form>
              {feedbackSent && <p role="status">已发送给社团管理者。</p>}
              {feedback.map((record) => <p key={record.id}>{record.body} · {record.status}{record.decision && ` · ${record.decision}`}</p>)}
            </details>
          )}
        </div>
      </div>

      {confirmCancel && (
        <div className="discover-cancel-registration">
          <p>确定取消报名吗？</p>
          <div>
            <button ref={keep} type="button" className="discover-secondary" onClick={() => {
              setConfirmCancel(false)
              register.current.focus({ preventScroll: true })
            }}>
              保留报名
            </button>
            <button className="discover-primary" type="button" onClick={() => updateRegistration(false)}>确认取消</button>
          </div>
        </div>
      )}

      <footer className="discover-detail-footer">
        <FavoriteButton className="discover-detail-heart" title={title} saved={saved} onToggle={onFavorite} />
        <strong className="remaining-seats">{seatLabel(remaining)}</strong>
        <button
          ref={register}
          className="discover-primary"
          type="button"
          disabled={!registered && !canSignUp}
          onClick={() => registered ? setConfirmCancel(true) : updateRegistration(true)}
        >
          {actionLabel}
        </button>
        <p className="discover-registration-message" role="status">{message}</p>
      </footer>
    </DetailDialog>
  )
}
