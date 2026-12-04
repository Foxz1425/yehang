'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { likeCountText, TEXT } from '../lib/lang-dict'
import { readLang } from '../lib/lang-pref'
import { track } from '../lib/track'

const KEY = 'yehang.liked'
const VKEY = 'yehang.visitor'
const POLL = 60000

const tr = (key, lang) => (lang === 'zh' ? key : TEXT[key]?.[lang] || key)

const freshId = () => {
  try {
    const id = globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`
    return id.replace(/[^a-z0-9-]/g, '').slice(0, 36)
  } catch {
    return ''
  }
}

/**
 * 喜欢本站（v71 加人数，v72 改呈现，v97 换算法）。
 *
 *  - v97：一票一台浏览器。浏览器里放一个随机 id（只存它的哈希），同一个 Wi-Fi 下
 *    两个人的票各算各的——以前按 IP 算，朋友在同一个网里点，数字一动不动（用户报的「统计不到」）。
 *  - 人数由服务端先画进 HTML（initialCount），浏览器还没跑 JS 也不是先闪一个 0。
 *  - 数字会自己更新：切回这个标签页、窗口重新获得焦点、以及页面开着时的每分钟一次。
 *  - 写失败了不装成功：不会把按钮说成「喜欢过了」，也不会在本地记一笔，可以再按一次。
 *  - v72：老版本只在本机记过「已喜欢」、服务器没有这个人的，补记一次。
 *  - 整块挂 data-no-lang：全站语言层是整句查表 + 可还原，这里的字会随「按没按过」和「几个人」变。
 */
export default function LikeSite({ initialCount = null }) {
  const [liked, setLiked] = useState(false)
  const [count, setCount] = useState(typeof initialCount === 'number' ? initialCount : 0)
  const [lang, setLang] = useState('zh')
  const visitor = useRef('')
  const busy = useRef(false)

  const ask = useCallback((method) => {
    const headers = visitor.current ? { 'x-yehang-visitor': visitor.current } : {}
    return fetch('/like', { method, cache: 'no-store', headers })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
  }, [])

  const remember = useCallback((on) => {
    try {
      if (on) localStorage.setItem(KEY, '1')
      else localStorage.removeItem(KEY)
    } catch {}
  }, [])

  useEffect(() => {
    let alive = true
    let timer = 0

    const apply = (d) => {
      if (!alive || !d) return false
      if (typeof d.count === 'number') setCount(d.count)
      if (d.liked) {
        setLiked(true)
        remember(true)
      }
      return Boolean(d.liked)
    }

    const refresh = async () => {
      if (!alive || busy.current) return
      busy.current = true
      try {
        if (!apply(await ask('GET'))) {
          let local = false
          try {
            local = localStorage.getItem(KEY) === '1'
          } catch {}
          if (local) {
            // 补记：本机按过、服务器还不知道。补不上就别继续装「已喜欢」
            if (!apply(await ask('POST'))) {
              setLiked(false)
              remember(false)
            }
          }
        }
      } finally {
        busy.current = false
      }
    }

    const syncLang = () => {
      setLang(readLang())
      try {
        if (localStorage.getItem(KEY) === '1') setLiked(true)
      } catch {}
    }

    visitor.current = (() => {
      try {
        const saved = localStorage.getItem(VKEY)
        if (saved && /^[a-z0-9-]{8,64}$/.test(saved)) return saved
        const id = freshId()
        if (id) localStorage.setItem(VKEY, id)
        return id
      } catch {
        return ''
      }
    })()

    syncLang()
    window.addEventListener('yehang:lang', syncLang)
    refresh()

    const wake = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('focus', wake)
    timer = window.setInterval(wake, POLL)

    return () => {
      alive = false
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('focus', wake)
      window.removeEventListener('yehang:lang', syncLang)
    }
  }, [ask, remember])

  async function like() {
    if (liked || busy.current) return
    busy.current = true
    try {
      let d = await ask('POST')
      if (!d) {
        await new Promise((r) => window.setTimeout(r, 900))
        d = await ask('POST')
      }
      if (!d) return // 两次都没记上：按钮留在「喜欢本站」，可以再按
      if (typeof d.count === 'number') setCount(d.count)
      if (d.liked) {
        setLiked(true)
        remember(true)
        // 统计「喜欢成功」只在服务端真的记上了才发（d.liked=true）。
        // 自动补记那次（refresh 里的 POST）不算，那是老票认领，不是这次的动作。
        track('like-ok', { source: 'footer' })
      }
    } finally {
      busy.current = false
    }
  }

  const words = likeCountText(count, lang)

  return (
    <span className="like-wrap" data-no-lang="">
      <button
        type="button"
        className={`like${liked ? ' is-on' : ''}`}
        onClick={like}
        aria-pressed={liked}
        aria-label={tr(liked ? '已经喜欢过了' : '喜欢本站', lang)}
      >
        <span className="like__dot" aria-hidden="true" />
        {tr(liked ? '喜欢过了' : '喜欢本站', lang)}
      </button>
      <span className="like__count" aria-live="polite" aria-label={words} title={words}>
        <svg className="like__heart" viewBox="0 0 12 11" aria-hidden="true">
          <path d="M6 10.6C3.1 8.2 0 6.1 0 3.5 0 1.5 1.5 0 3.4 0 4.5 0 5.5.6 6 1.4c.5-.8 1.5-1.4 2.6-1.4C10.5 0 12 1.5 12 3.5c0 2.6-3.1 4.7-6 7.1Z" />
        </svg>
        {count}
      </span>
    </span>
  )
}
