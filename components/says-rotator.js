'use client'

import { useEffect, useState, useRef, useMemo } from 'react'
import { readLang } from '../lib/lang-pref'

/**
 * 一言自动换：页面上方那一句每隔几秒自己换一条（从整份列表里随机挑，
 * 不重复上一句），下面完整的列表照旧。数据是服务端给的，不再请求。
 */
export default function SaysRotator({ items = [] }) {
  const [index, setIndex] = useState(0)
  const [fade, setFade] = useState(true)
  const [lang, setLang] = useState('zh')
  const timerRef = useRef(0)
  const fadeTimerRef = useRef(0)

  // 轮播是客户端自己换句，data-t-xx 跟不上，所以这里自己认当前语言
  useEffect(() => {
    const read = () => setLang(readLang())
    read()
    window.addEventListener('yehang:lang', read)
    return () => window.removeEventListener('yehang:lang', read)
  }, [])

  useEffect(() => {
    if (items.length < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const swap = () => {
      setFade(false)
      fadeTimerRef.current = window.setTimeout(() => {
        setIndex((prev) => {
          let next = prev
          while (next === prev && items.length > 1) {
            next = Math.floor(Math.random() * items.length)
          }
          return next
        })
        setFade(true)
        timerRef.current = window.setTimeout(swap, 6200)
      }, 320)
    }

    timerRef.current = window.setTimeout(swap, 6200)
    return () => {
      window.clearTimeout(timerRef.current)
      window.clearTimeout(fadeTimerRef.current)
    }
  }, [items.length])

  // 缓存过滤后的池子，避免每次渲染都重新计算
  const pool = useMemo(() => {
    return lang === 'zh' ? items : items.filter((i) => i.textLang?.[lang])
  }, [items, lang])

  if (!pool.length) return null

  const item = pool[index % pool.length]
  const text = (lang !== 'zh' && item.textLang?.[lang]) || item.text
  const by = (lang !== 'zh' && item.byLang?.[lang]) || item.by

  return (
    <div className={`now-say${fade ? ' is-in' : ''}`}>
      <p className="now-say__text">{text}</p>
      {by ? <p className="now-say__by">{by}</p> : null}
    </div>
  )
}
