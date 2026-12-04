'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const API = '/api/v3'

const timeFmt = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

function fmt(value) {
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '' : timeFmt.format(d)
}

export default function Comments({ refId, count = 0 }) {
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(count)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ author: '', mail: '', text: '' })
  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const res = await fetch(
        `${API}/comments/ref/${refId}?page=1&size=20&sort=newest&_t=${Date.now()}`,
        { headers: { accept: 'application/json' }, cache: 'no-store' }
      )
      const json = await res.json()
      setItems(json.data || [])
      setTotal(json.meta?.pagination?.total ?? (json.data || []).length)
    } catch {
      setError('没读到留言')
    } finally {
      setLoading(false)
    }
  }, [refId])

  useEffect(() => {
    load()
  }, [load])

  // 这些字是取回来 / 提交之后才出现的，语言层挂载时还没它们：
  // 内容一变就让语言层再走一遍（第一次跳过，挂载时它已经走过）
  const firstRun = useRef(true)
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false
      return
    }
    window.dispatchEvent(new Event('yehang:lang-reapply'))
  }, [items, total, loading, notice, error])

  async function submit(event) {
    event.preventDefault()
    setError('')
    setNotice('')

    const author = form.author.trim()
    const mail = form.mail.trim()
    const text = form.text.trim()

    if (!author || author.length > 20) return setError('称呼请填 1–20 个字')
    if (!mail) return setError('邮箱填一下（不会公开）')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return setError('邮箱格式好像不对（不会公开）')
    if (!text || text.length > 500) return setError('留言请填 1–500 字')

    setSending(true)
    try {
      const res = await fetch(`${API}/comments/guest/${refId}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ author, mail, text }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.error?.message || json?.message || `HTTP ${res.status}`)
      }
      setForm({ author, mail, text: '' })
      setNotice('留上了。')
      await load()
    } catch (e) {
      setError(e.message || '没送出去，稍后再试')
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="comments" id="comments">
      <div className="comments__head">
        <h2 className="comments__title">留言</h2>
        <span className="comments__count">{`${total} 条`}</span>
      </div>

      {loading ? (
        <p className="comments__note">正在读…</p>
      ) : items.length ? (
        <ul className="comment-list">
          {items.map((c) => (
            <li className="comment" key={c.id}>
              <img className="comment__avatar" src={c.avatar} alt="" width="38" height="38" loading="lazy" />
              <div className="comment__body">
                <p className="comment__meta">
                  <span className="comment__author">{c.author}</span>
                  {c.is_owner_reply ? <span className="comment__badge">作者</span> : null}
                  <time dateTime={c.created_at}>{fmt(c.created_at)}</time>
                </p>
                <p className="comment__text">{c.text}</p>
                {Array.isArray(c.replies) && c.replies.length ? (
                  <ul className="comment__replies">
                    {c.replies.map((r) => (
                      <li key={r.id}>
                        <span className="comment__author">{r.author}</span>
                        <span className="comment__reply-text">{r.text}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="comments__note">还没有人说话。第一句留给你。</p>
      )}

      <form className="comment-form" onSubmit={submit}>
        <p className="comment-form__label">写一句</p>
        <div className="comment-form__row">
          <input
            className="comment-input"
            placeholder="称呼"
            maxLength={20}
            value={form.author}
            onChange={(e) => setForm({ ...form, author: e.target.value })}
            autoComplete="nickname"
            aria-label="称呼"
          />
          <input
            className="comment-input"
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
          className="comment-input comment-textarea"
          placeholder="想说的话…（最多 500 字）"
          maxLength={500}
          rows={4}
          value={form.text}
          onChange={(e) => setForm({ ...form, text: e.target.value })}
          aria-label="留言内容"
        />
        <div className="comment-form__foot">
          <span className="comment-form__count">{form.text.length}/500</span>
          <div className="comment-form__actions">
            {error ? <span className="comment-form__error">{error}</span> : null}
            {notice ? <span className="comment-form__notice">{notice}</span> : null}
            <button type="submit" className="comment-submit" disabled={sending}>
              {sending ? '送…' : '送出'}
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}
