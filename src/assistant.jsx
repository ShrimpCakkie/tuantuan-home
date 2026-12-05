import { Bot, Send } from "lucide-react"
import { EventCard } from "./event-card.jsx"
import "./assistant.css"

const exampleEventIds = ["discover-14", "discover-12"]

export function AssistantPage({ events }) {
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
        <h2 id="assistant-example-title">示例对话</h2>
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
              {recommendations.map((event) => <EventCard key={event.id} event={event} preview />)}
            </div>
          </li>
        </ol>
      </section>

      <div className="assistant-composer inset-section">
        <input
          type="text"
          aria-label="描述你想参加的活动"
          aria-describedby="assistant-example-title"
          placeholder="描述你想参加的活动"
          readOnly
        />
        <button type="button" aria-label="发送" disabled>
          <Send size={20} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
    </main>
  )
}
