import { Bot, Send } from "lucide-react"
import { useState } from "react"
import { EventCard } from "./event-card.jsx"
import { demoRequest, standalone } from "./demo-api.js"
import "./assistant.css"

const exampleEventIds = ["discover-14", "discover-12"]

export function AssistantPage({ events, onOpen }) {
  const [draft, setDraft] = useState("")
  const [requests, setRequests] = useState([])

  async function submit(event) {
    event.preventDefault()
    const text = draft.trim()
    if (!text) return
    setDraft("")
    if (!standalone) {
      try {
        const ids = await demoRequest("assistant", "POST", { query: text })
        setRequests((previous) => [...previous, { text, matches: ids.map((id) => events.find((event) => event.id === id)).filter(Boolean) }])
        return
      } catch { /* Local matching remains available during service interruptions. */ }
    }
    const term = text.toLocaleLowerCase("zh-CN")
    const exact = events.filter((record) => [record.title, record.venue, record.category, record.department].some((field) =>
      field.toLocaleLowerCase("zh-CN").includes(term)))
    const pairs = term.match(/[\p{Script=Han}]{2}|[a-z0-9]{2,}/gu) ?? []
    const ranked = events.map((record) => {
      const content = [record.title, record.venue, record.category, record.department, record.summary].join(" ").toLocaleLowerCase("zh-CN")
      return { record, score: pairs.filter((pair) => content.includes(pair)).length }
    }).filter(({ score }) => score > 0).sort((left, right) => right.score - left.score)
    setRequests((previous) => [...previous, { text, matches: (exact.length ? exact : ranked.map(({ record }) => record)).slice(0, 3) }])
  }

  const recommendations = exampleEventIds
    .map((id) => events.find((event) => event.id === id))
    .filter(Boolean)

  return (
    <main className="assistant-page" aria-labelledby="assistant-title">
      <header className="assistant-header inset-section">
        <span className="assistant-avatar" aria-hidden="true"><Bot size={23} strokeWidth={1.8} /></span>
        <h1 id="assistant-title">团团</h1>
      </header>

      <section className="assistant-transcript inset-section" aria-labelledby="assistant-example-title" tabIndex={0}>
        <h2 id="assistant-example-title">团团演示 · 本地活动匹配</h2>
        <ol className="assistant-messages" role="list">
          <li>
            <p className="assistant-bubble assistant-bubble--user">
              <span className="assistant-speaker">用户：</span>
              我下午或晚上有空，想在犀浦校区参加活动。最近有读书会或辩论赛吗？
            </p>
          </li>
          <li>
            <p className="assistant-bubble assistant-bubble--reply">
              <span className="assistant-speaker">团团：</span>
              有两场符合你的时间。想看比赛，可以去下午的利兹学院新生辩论赛决赛；想和同学聊书，可以选晚上的《月亮与六便士》图书分享会。
            </p>
            <div className="popular-list assistant-recommendations">
              {recommendations.map((event) => <EventCard key={event.id} event={event} preview onOpen={onOpen} />)}
            </div>
          </li>
          {requests.map(({ text, matches }, index) => (
            <li key={index}>
              <p className="assistant-bubble assistant-bubble--user">用户：{text}</p>
              <p className="assistant-bubble assistant-bubble--reply" role="status">
                {matches.length ? "团团：找到这些相关活动。" : "团团：暂无匹配活动，试试校区、活动类别或活动名称。"}
              </p>
              <div className="popular-list assistant-recommendations">
                {matches.map((event) => <EventCard key={event.id} event={event} preview onOpen={onOpen} />)}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <form className="assistant-composer inset-section" onSubmit={submit}>
        <input
          type="text"
          maxLength={300}
          aria-label="描述你想参加的活动"
          aria-describedby="assistant-example-title"
          placeholder="描述你想参加的活动"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit" aria-label="发送" disabled={!draft.trim()}>
          <Send size={20} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </form>
    </main>
  )
}
