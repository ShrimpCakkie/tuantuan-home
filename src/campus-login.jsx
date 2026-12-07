import { useLanguage } from "./language.jsx"
import { ArrowLeft } from "lucide-react"
import { useState } from "react"
import { assetUrl } from "./components.jsx"
import { profileAccounts } from "./profile-data.js"
import "./campus-login.css"
import { demoRequest, queueMutation, standalone } from "./demo-api.js"
import { demoId } from "./demo-workflows.js"

const demoPassword = "tuantuan"

export function CampusLogin({ mainRef, profiles, onChoose, onBack }) {
  const { t } = useLanguage()
  const [panel, setPanel] = useState(null)
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)

  async function choose(role, password = demoPassword) {
    if (busy) return
    setBusy(true)
    try {
      const authenticated = standalone ? role : (await demoRequest("demo-login", "POST", {
        username: profileAccounts[role].username, password,
      })).role
      if (onChoose(authenticated) === false) setMessage("此演示账号已停用，请联系网站管理者。")
    } catch (error) {
      setMessage(error.status === 403 ? "此演示账号已停用，请联系网站管理者。"
        : error.status === 401 ? "学号、工号或演示密码不正确。" : "登录服务暂不可用，请稍后再试。")
    } finally {
      setBusy(false)
    }
  }

  function togglePanel(next) {
    setMessage("")
    setPanel((previous) => previous === next ? null : next)
  }

  function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const account = Object.entries(profileAccounts)
      .find(([, details]) => details.username === String(form.get("username")).trim().toUpperCase())
    if (!account || (standalone && form.get("password") !== demoPassword)) {
      setMessage("学号、工号或演示密码不正确。")
      return
    }
    choose(account[0], form.get("password"))
  }

  async function register(event) {
    event.preventDefault()
    const nickname = String(new FormData(event.currentTarget).get("nickname")).trim()
    if (!nickname || busy) return
    setBusy(true)
    try {
      const record = { id: demoId(), nickname, at: new Date().toISOString() }
      if (standalone) localStorage.setItem("tuantuan.demo-registration", JSON.stringify(record))
      else await queueMutation(`workflows/registrations/${record.id}`, record)
      setPanel("registered")
    } catch {
      setMessage("暂时无法保存演示注册，请重试。")
    } finally {
      setBusy(false)
    }
  }

  return (
    <main ref={mainRef} className="campus-login" aria-labelledby="profile-title"
      style={{ backgroundImage: `url("${assetUrl("login-campus.webp")}")` }}>
      <button className="campus-login-back" type="button" onClick={onBack} aria-label={t("返回")}>
        <ArrowLeft size={22} />
      </button>
      <section className="campus-login-card">
        <header className="campus-login-brand">
          <div><strong>西南交通大学</strong><small>Southwest Jiaotong University</small></div>
          <h1 id="profile-title" tabIndex={-1}>交大团团</h1>
        </header>
        <form onSubmit={submit} onChange={() => setMessage("")}>
          <input name="username" aria-label={t("学号或工号")} placeholder={t("学号")} autoComplete="off" required />
          <input name="password" aria-label={t("密码")} placeholder={t("密码")} type="password" autoComplete="off" required />
          <button className="campus-login-primary" type="submit" disabled={busy}>{t("登录")}</button>
          <button type="button" onClick={() => togglePanel("sso")}>
            {t("学校统一身份认证")}
          </button>
        </form>
        <div className="campus-login-links">
          <button type="button" onClick={() => togglePanel("help")}>{t("登录遇到问题")}</button>
          <span aria-hidden="true">|</span>
          <button type="button" onClick={() => togglePanel("register")}>{t("用户注册")}</button>
        </div>
        <button className="campus-login-demo" type="button" aria-expanded={panel === "accounts"}
          onClick={() => togglePanel("accounts")}>{t("使用演示账号")}</button>
        {message && <p className="campus-login-message" role="alert">{message}</p>}
        {panel === "sso" && (
          <section className="campus-login-message" aria-label="统一认证演示">
            <p>学校统一身份认证演示。以预置学生身份模拟授权并返回平台。</p>
            <button className="discover-primary" type="button" onClick={() => choose("student")}>模拟授权并登录</button>
          </section>
        )}
        {panel === "help" && <p className="campus-login-message" role="status">演示密码为 tuantuan。展开演示账号可查看学号或工号，也可直接进入。</p>}
        {panel === "register" && (
          <form className="campus-login-message" aria-label="用户注册演示" onSubmit={register}>
            <p>用户注册演示。请输入测试昵称，完成后使用预置学生账号体验。</p>
            <input name="nickname" aria-label="测试昵称" placeholder="测试昵称" maxLength={30} required />
            <button className="campus-login-primary" type="submit" disabled={busy}>完成演示注册</button>
          </form>
        )}
        {panel === "registered" && (
          <section className="campus-login-message">
            <p role="status">已完成演示注册流程。</p>
            <button className="discover-primary" type="button" onClick={() => choose("student")}>进入学生演示</button>
          </section>
        )}
        {panel === "accounts" && (
          <ul className="campus-login-accounts">
            {Object.entries(profileAccounts).map(([role, { label, username }]) => (
              <li key={role}>
                <button type="button" onClick={() => choose(role)}>
                  {label} · {profiles[role].profile.displayName}<small>{username}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
