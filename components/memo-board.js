'use client'

import { useEffect, useState } from 'react'
import { formatStamp } from '../lib/format'
import { track } from '../lib/track'

const fmt = (v) => formatStamp(v)

// 留言是别人写的字，语言层换不了，服务端已经把三种译文翻好塞在 i18n 里
const MEMO_LANGS = ['ja', 'ko', 'en']

/** 一条留言/回复的正文：中文一份 + 有译文时的日/韩/英，靠 data-i18n-group 切 */
function Body({ entry, className }) {
  return (
    <div data-i18n-group="">
      <p className={className}>
        <span data-lang-body="zh">{entry.text}</span>
        {MEMO_LANGS.map((code) =>
          entry.i18n && entry.i18n[code] ? (
            <span key={code} data-lang-body={code} hidden>
              {entry.i18n[code]}
            </span>
          ) : null
        )}
      </p>
    </div>
  )
}

/**
 * 留言板：跟文章下的留言是一套——都挂在 mx-core 的 comments 上。
 * 访客在这里写，站长在后台「评论」里回；回复会作为 replies 一起读回来。
 */
export default function MemoBoard({ initial = [] }) {
  const [items, setItems] = useState(initial)
  const [form, setForm] = useState({ author: '', mail: '', text: '' })
  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    fetch('/guestbook', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (alive && Array.isArray(json.data)) setItems(json.data)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  // 留言换了（新的一条、或者重新拉过），语言层要重切一次，不然新节点全显示中文
  useEffect(() => {
    window.dispatchEvent(new Event('yehang:lang-reapply'))
  }, [items])

  async function submit(event) {
    event.preventDefault()
    setError('')
    setNotice('')

    const author = form.author.trim()
    const mail = form.mail.trim()
    const text = form.text.trim()
    if (!author) return setError('称呼总要留一个')
    // 邮箱是 core 认人的必填项（不公开）；前端先拦，后端 400 兜底，
    // 不再拿空邮箱去换一个 500「没存上」（第二阶段收尾修）。
    if (!mail) return setError('邮箱填一下（不会公开）')
    if (!text) return setError('写点东西再送')

    setSending(true)
    try {
      const res = await fetch('/guestbook', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ author, mail, text }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || '没存上')
      setItems((prev) => [json.data, ...prev])
      setForm({ author, mail, text: '' })
      setNotice('留上了。')
      // 统计「留言成功」只认服务端落库成功这一次；表单报错、被限流都不发。
      // 不上报「有没有留邮箱」——那是用户身份信息，统计用不到。
      track('memo-ok')
    } catch (e) {
      setError(e.message || '没存上，稍后再试')
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="memo">
      <div className="memo__head">
        <h2 className="memo__title">说过的话</h2>
        <span className="memo__count">{`${items.length} 条`}</span>
      </div>

      {items.length ? (
        <ul className="memo-list">
          {items.map((m) => (
            <li className="memo-item" key={m.id}>
              <Body entry={m} className="memo-item__text" />
              <p className="memo-item__meta">
                <span className="memo-item__author">{m.author}</span>
                <time dateTime={m.at}>{fmt(m.at)}</time>
              </p>

              {m.replies && m.replies.length ? (
                <ul className="memo-replies">
                  {m.replies.map((r) => (
                    <li className="memo-reply" key={r.id}>
                      <Body entry={r} className="memo-reply__text" />
                      <p className="memo-item__meta">
                        <span className="memo-item__author">{r.author}</span>
                        <time dateTime={r.at}>{fmt(r.at)}</time>
                        {r.owner ? <span className="memo-item__badge">作者</span> : null}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="memo__empty">还没有人写字。第一句留给你。</p>
      )}

      <form className="memo-form" onSubmit={submit}>
        <div className="memo-form__row">
          <input
            className="memo-input"
            placeholder="称呼"
            maxLength={20}
            value={form.author}
            onChange={(e) => setForm({ ...form, author: e.target.value })}
            autoComplete="nickname"
            aria-label="称呼"
          />
          <input
            className="memo-input"
            type="email"
            placeholder="邮箱（必填，不会公开）"
            maxLength={50}
            required
            value={form.mail}
            onChange={(e) => setForm({ ...form, mail: e.target.value })}
            autoComplete="email"
            aria-label="邮箱"
          />
        </div>
        <textarea
          className="memo-input memo-textarea"
          placeholder="想说的话…（最多 500 字）"
          maxLength={500}
          rows={4}
          value={form.text}
          onChange={(e) => setForm({ ...form, text: e.target.value })}
          aria-label="留言内容"
        />
        <div className="memo-form__foot">
          <span className="memo-form__count">{form.text.length}/500</span>
          <div className="memo-form__actions">
            {error ? <span className="memo-form__error">{error}</span> : null}
            {notice ? <span className="memo-form__notice">{notice}</span> : null}
            <button type="submit" className="btn" disabled={sending}>
              {sending ? '送…' : '送出'}
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}
