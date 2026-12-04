'use client'

import { useEffect, useMemo, useState } from 'react'

const EMPTY = { name: '', url: '', desc: '', avatar: '' }

/**
 * 申请友链：填完直接递到后台「待审核」，站长点通过，这一颗才挂上来。
 * 「复制内容」留给递不出去的时候——粘到哪儿都行。
 */
export default function LinkForm({ own = { title: '本站', url: '/' } }) {
  const [form, setForm] = useState(EMPTY)
  const [copied, setCopied] = useState(false)
  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  // 每递成功一次就换一个 key，回执那条线才肯重画
  const [sentKey, setSentKey] = useState(0)

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }))

  const body = useMemo(() => {
    const lines = [
      `站点名称：${form.name || '—'}`,
      `站点地址：${form.url || '—'}`,
      `站描述：${form.desc || '—'}`,
      form.avatar ? `头像地址：${form.avatar}` : '',
      '',
      `（本站：${own.title} ${own.url}）`,
    ]
    return lines.filter(Boolean).join('\n')
  }, [form, own])

  const ready = form.name.trim() && form.url.trim() && form.desc.trim()

  // 递完之后的字是后出现的，语言层得再切一次（坑 72）
  useEffect(() => {
    window.dispatchEvent(new Event('yehang:lang-reapply'))
  }, [notice, error])

  async function submit(event) {
    event.preventDefault()
    if (!ready || sending) return
    setNotice('')
    setError('')
    setSending(true)
    try {
      const res = await fetch('/friend-apply', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          url: form.url.trim(),
          desc: form.desc.trim(),
          avatar: form.avatar.trim(),
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json?.ok) {
        const code = json?.code
        setError(
          code === 'dup'
            ? '这一份已经递过了。'
            : code === 'subpath'
              ? '只收一个站，不收里面的某一页。'
              : code === 'closed'
                ? '这会儿不收。'
                : code === 'url'
                  ? '网址没带 http。'
                  : code === 'slow'
                    ? '刚递过一份，歇一会儿再来。'
                    : code === 'bad'
                      ? '还差一句。'
                      : '没送出去。'
        )
        return
      }
      setForm(EMPTY)
      setSentKey((n) => n + 1)
      setNotice('递上了。通过了才有这一颗。')
    } catch {
      setError('没送出去。')
    } finally {
      setSending(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(body)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {}
  }

  return (
    <form className="linkform" onSubmit={submit}>
      <div className="linkform__grid">
        <div className="linkform__fields">
          <label className="linkform__field">
            <span className="linkform__label">站点名称</span>
            <input className="memo-input" value={form.name} onChange={set('name')} maxLength={40} placeholder="叫什么" />
          </label>
          <label className="linkform__field">
            <span className="linkform__label">站点地址</span>
            <input
              className="memo-input"
              value={form.url}
              onChange={set('url')}
              maxLength={120}
              placeholder="https://"
              inputMode="url"
            />
          </label>
          <label className="linkform__field linkform__field--wide">
            <span className="linkform__label">站描述</span>
            <input
              className="memo-input"
              value={form.desc}
              onChange={set('desc')}
              maxLength={60}
              placeholder="一句话，别太长"
            />
          </label>
          <label className="linkform__field">
            <span className="linkform__label">头像地址</span>
            <input
              className="memo-input"
              value={form.avatar}
              onChange={set('avatar')}
              maxLength={160}
              placeholder="选填，直链"
              inputMode="url"
            />
          </label>
        </div>

        <aside className="linkform__preview">
          <p className="linkform__preview-label">你的站点</p>
          <div className="linkform__card">
            <p className="linkform__card-title">{form.name || '站点名称'}</p>
            <p className="linkform__card-desc">{form.desc || '简介会出现在这里。'}</p>
            <p className="linkform__card-url">{(form.url || 'https://').replace(/^https?:\/\//, '')}</p>
          </div>
          <p className="linkform__hint">填完点「送出」，会直接递到后台。通过了才挂上来。</p>
        </aside>
      </div>

      {error ? (
        <p className="linkform__msg linkform__msg--error" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="linkform__sent" role="status" key={sentKey}>
          <span className="linkform__sent-mark" aria-hidden="true">
            <span className="linkform__sent-line" />
            <span className="linkform__sent-dot" />
          </span>
          <span className="linkform__sent-text">{notice}</span>
        </p>
      ) : null}

      <div className="linkform__foot">
        <button
          type="button"
          className="linkform__ghost"
          onClick={() => {
            setForm(EMPTY)
            setCopied(false)
            setNotice('')
            setError('')
          }}
        >
          重置
        </button>
        <button type="button" className="linkform__ghost" onClick={copy}>
          {copied ? '复制好了' : '复制内容'}
        </button>
        <button type="submit" className="btn" disabled={!ready || sending}>
          {sending ? '送…' : '送出'}
        </button>
      </div>
    </form>
  )
}
