import { ArrowLeft, ChevronRight, UserRound } from "lucide-react"
import { useLayoutEffect, useRef, useState } from "react"
import { Portrait } from "./components.jsx"
import { profileAccounts, profileFields, profileRoot, settingsPages } from "./profile-data.js"
import "./profile.css"

const titles = {
  hub: "我的",
  login: "演示账号登录",
  details: "个人资料",
  edit: "更改个人资料",
}

const profilePath = (view) => view === "hub" ? profileRoot : `${profileRoot}/${view}`

function ProfileLink({ view, onNavigate, children, ...props }) {
  return (
    <a
      href={profilePath(view)}
      {...props}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
        event.preventDefault()
        onNavigate(view)
      }}
    >
      {children}
    </a>
  )
}

function MenuLink({ view, onNavigate, children }) {
  return (
    <ProfileLink className="profile-row profile-menu-link" view={view} onNavigate={onNavigate}>
      <span>{children}</span><ChevronRight size={18} aria-hidden="true" />
    </ProfileLink>
  )
}

function ProfileHub({ state, pages, notice, onNavigate, onSignOut }) {
  const account = profileAccounts[state.role]
  return (
    <>
      <header className="profile-account">
        {state.signedIn ? (
          <ProfileLink className="profile-avatar" view="details" onNavigate={onNavigate} aria-label="个人资料">
            <Portrait file="zhou.jpg" isHeader />
          </ProfileLink>
        ) : (
          <ProfileLink className="profile-guest-avatar" view="login" onNavigate={onNavigate} aria-label="未登录，点击登录">
            <UserRound size={24} strokeWidth={1.8} aria-hidden="true" />
          </ProfileLink>
        )}
        <h1 id="profile-title" tabIndex={-1}>{state.signedIn ? state.profile.displayName : "未登录"}</h1>
        {state.signedIn && (
          <p className="profile-account-meta">
            {state.profile.department && <>{state.profile.department}{" · "}</>}
            <span>{account.username}</span>
          </p>
        )}
        {state.signedIn ? (
          <button className="profile-account-action" type="button" onClick={onSignOut}>退出登录</button>
        ) : (
          <ProfileLink className="profile-account-action" view="login" onNavigate={onNavigate}>登录</ProfileLink>
        )}
      </header>
      <p className="profile-status profile-notice" role="status">{notice}</p>
      <nav className="profile-menu" aria-label="设置">
        {pages.map(({ id, title }) => <MenuLink key={id} view={id} onNavigate={onNavigate}>{title}</MenuLink>)}
      </nav>
    </>
  )
}

function LoginChooser({ profiles, onChoose }) {
  return (
    <div className="profile-menu">
      {Object.entries(profileAccounts).map(([role, { label }]) => (
        <button className="profile-row profile-menu-link" type="button" key={role} onClick={() => onChoose(role)}>
          <span>{label} · {profiles[role].profile.displayName}</span><ChevronRight size={18} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

function ProfileDetails({ state, onNavigate }) {
  const { profile, role } = state
  const { username, label } = profileAccounts[role]
  const fields = [
    ["姓名", profile.displayName],
    ["学/工号", username],
    ["院系 / 部门", profile.department],
    ["校园邮箱", profile.email],
    ["联系电话", profile.phone],
    ["平台身份", label],
  ]
  return (
    <>
      <h2 className="profile-section-heading">基本信息</h2>
      <dl className="profile-facts">
        {fields.map(([heading, value]) => (
          <div key={heading}><dt>{heading}</dt><dd>{value || "未填写"}</dd></div>
        ))}
      </dl>
      <MenuLink view="edit" onNavigate={onNavigate}>更改个人资料</MenuLink>
    </>
  )
}

function ProfileEditor({ profile, onSave, onCancel }) {
  const [status, setStatus] = useState("")

  function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    for (const { name } of profileFields) {
      const input = form.elements.namedItem(name)
      input.value = input.value.trim()
    }
    if (!form.reportValidity()) return
    const saved = onSave(Object.fromEntries(new FormData(form)))
    setStatus(saved ? "个人资料已保存到此浏览器。" : "个人资料已更新，浏览器未能保存。")
  }

  return (
    <form className="profile-editor" onSubmit={submit}>
      <fieldset>
        <legend>基本信息</legend>
        {profileFields.map(({ name, label, required, ...input }) => (
          <label key={name} className="profile-editor-field">
            <span>{label}{required && "（必填）"}</span>
            <input name={name} defaultValue={profile[name]} required={required} {...input} />
          </label>
        ))}
      </fieldset>
      <div className="profile-form-actions">
        <button className="profile-primary" type="submit">保存更改</button>
        <button className="profile-text-action" type="button" onClick={onCancel}>取消</button>
      </div>
      <p className="profile-status" role="status">{status}</p>
    </form>
  )
}

function PreferenceRows({ fields, values, onChange }) {
  const [status, setStatus] = useState("")

  function update(event, name) {
    const { type, checked, value } = event.target
    const saved = onChange(name, type === "checkbox" ? checked : value)
    setStatus(saved ? "设置已保存到此设备。" : "设置已生效，浏览器未能保存。")
  }

  return (
    <div>
      {fields.map(({ name, label, options, heading }) => {
        const id = `profile-setting-${name}`
        return (
          <div key={name}>
            {heading && <h2 className="profile-section-heading">{heading}</h2>}
            <div className="profile-row profile-control">
              <label htmlFor={id}>{label}</label>
              {options ? (
                <select id={id} name={name} value={values[name]} onChange={(event) => update(event, name)}>
                  {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
                </select>
              ) : (
                <input type="checkbox" id={id} name={name} checked={values[name]} onChange={(event) => update(event, name)} />
              )}
            </div>
          </div>
        )
      })}
      <p className="profile-status" role="status">{status}</p>
    </div>
  )
}

function ProfileDataSettings({ onReset }) {
  const [status, setStatus] = useState("")
  function reset() {
    if (!window.confirm("确定恢复当前角色的默认设置吗？")) return
    const saved = onReset()
    setStatus(saved ? "已恢复默认设置。" : "已恢复默认设置，浏览器未能保存。")
  }
  return (
    <div className="profile-data-settings">
      <button className="profile-primary" type="button" onClick={reset}>恢复默认设置</button>
      <p className="profile-status" role="status">{status}</p>
    </div>
  )
}

function ProfileHelp({ initialDraft, onSave, onNavigate }) {
  const [draft, setDraft] = useState(initialDraft)
  const [status, setStatus] = useState("")

  function submit(event) {
    event.preventDefault()
    const text = draft.trim()
    if (!text) {
      setStatus("请输入问题描述。")
      event.currentTarget.elements.namedItem("feedback").focus()
      return
    }
    setDraft(text)
    setStatus(onSave(text) ? "草稿已保存到此设备。" : "浏览器未能保存草稿。")
  }

  return (
    <div className="profile-help">
      <details>
        <summary className="profile-row">如何修改个人资料？</summary>
        <p>打开「个人资料」，点击「更改个人资料」即可修改。</p>
        <MenuLink view="details" onNavigate={onNavigate}>打开个人资料</MenuLink>
      </details>
      <details>
        <summary className="profile-row">如何放大文字或提高对比度？</summary>
        <p>在「无障碍」中可以调整文字大小、行距和对比度。</p>
        <MenuLink view="accessibility" onNavigate={onNavigate}>打开无障碍设置</MenuLink>
      </details>
      <details>
        <summary className="profile-row">报告问题</summary>
        <form className="profile-feedback" onSubmit={submit}>
          <label htmlFor="profile-feedback">问题描述</label>
          <textarea
            id="profile-feedback"
            name="feedback"
            rows={4}
            maxLength={1000}
            placeholder="填写页面和遇到的问题"
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value)
              setStatus("")
            }}
          />
          <button className="profile-primary" type="submit">保存到本机草稿</button>
          <p className="profile-status" role="status">{status}</p>
        </form>
      </details>
    </div>
  )
}

export function ProfilePage({ hash, navigate, state }) {
  const [notice, setNotice] = useState("")
  const main = useRef(null)
  const pages = settingsPages(state.role)
  const section = hash.split("?")[0].slice(profileRoot.length + 1)
  const page = pages.find(({ id }) => id === section)
  const requested = page || Object.hasOwn(titles, section) ? section : "hub"
  const isProtected = requested !== "hub" && requested !== "login"
  const gated = !state.signedIn && isProtected
  const view = gated ? "hub" : requested
  const title = titles[view] ?? page.title
  const display = state.signedIn ? state.settings : {}

  useLayoutEffect(() => {
    document.title = `${title} · 交大团团`
    window.scrollTo(0, 0)
    main.current.querySelector("h1").focus({ preventScroll: true })
  }, [hash, title, state.signedIn])

  function open(view) {
    if (!state.signedIn && view !== "login" && view !== "hub") {
      setNotice("请先登录，再查看或修改设置。")
      return
    }
    setNotice("")
    navigate(profilePath(view), { parent: hash })
  }

  function goBack() {
    const parent = window.history.state?.parent
    if (parent === profileRoot || parent?.startsWith(`${profileRoot}/`)) window.history.back()
    else navigate(profilePath(view === "edit" ? "details" : "hub"), { replace: true })
  }

  function signIn(role) {
    const saved = state.signIn(role)
    setNotice(saved ? "" : "已进入本次演示，浏览器未能保存登录状态。")
    navigate(profileRoot, { replace: true })
  }

  function signOut() {
    const saved = state.signOut()
    setNotice(saved ? "" : "已退出本次演示，浏览器未能保存登录状态。")
  }

  let content
  if (view === "hub") {
    content = (
      <ProfileHub
        state={state} pages={pages} notice={gated ? "请先登录，再查看此内容。" : notice}
        onNavigate={open} onSignOut={signOut}
      />
    )
  } else if (view === "login") {
    content = <LoginChooser profiles={state.profiles} onChoose={signIn} />
  } else if (view === "details") {
    content = <ProfileDetails state={state} onNavigate={open} />
  } else if (view === "edit") {
    content = <ProfileEditor key={state.role} profile={state.profile} onSave={state.saveProfile} onCancel={goBack} />
  } else if (view === "data") {
    content = <ProfileDataSettings key={state.role} onReset={state.resetSettings} />
  } else if (view === "help") {
    content = <ProfileHelp key={state.role} initialDraft={state.feedback} onSave={state.saveFeedback} onNavigate={open} />
  } else {
    content = <PreferenceRows key={`${state.role}-${view}`} fields={page.fields} values={state.settings} onChange={state.changeSetting} />
  }

  return (
    <main
      ref={main}
      id="profile-content"
      className="home inset-section profile-page"
      data-text-size={display.textSize}
      data-contrast={display.contrast || undefined}
      data-focus={display.focus || undefined}
      data-motion={display.motion || undefined}
      data-spacing={display.readableSpacing || undefined}
      aria-labelledby="profile-title"
      tabIndex={-1}
    >
      <a className="profile-skip" href="#profile-content" onClick={(event) => {
        event.preventDefault()
        main.current.focus()
      }}>跳到主要内容</a>
      {view !== "hub" && (
        <header className="profile-toolbar">
          <button className="profile-back" type="button" aria-label="返回" onClick={goBack}>
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <h1 id="profile-title" tabIndex={-1}>{title}</h1>
        </header>
      )}
      {content}
    </main>
  )
}
