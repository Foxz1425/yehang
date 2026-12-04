'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

function shortText(text, max = 14) {
  const t = String(text || '').replace(/\s+/g, ' ').trim()
  if (!t) return ''
  return t.length > max ? `${t.slice(0, max)}…` : t
}

function TopButton() {
  return (
    <button
      type="button"
      className="read-rail__top"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <circle cx="12" cy="12" r="9.2" />
        <path d="M12 16.5V8M8.5 11.5 12 8l3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      回到顶部
    </button>
  )
}

/**
 * 文章页右侧。
 *  - 有 `##` 小标题：鼠标在正文上是一根带小节点的尺，移出正文展开成目录；
 *  - 没有小标题（散文）：只有一根进度线、一颗梅点和百分比，不按段落切。
 * 两层都绝对定位在同一条轨道里，切换只淡入淡出，不跳高度。
 */
export default function ArticleSide({ headings = [] }) {
  const byHeading = headings.length > 0
  const [marks, setMarks] = useState([])
  const [active, setActive] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const marksRef = useRef([])
  const bodyRef = useRef(null)
  const raf = useRef(0)
  const listRef = useRef(null)
  // v76：滚动进度不再每帧 setState（每秒几十次重渲染最费主线程），
  // 直接改这几处 DOM 的样式；React 只在「换到哪一节 / 展开」时重渲染。
  const progressRef = useRef(0)
  const activeRef = useRef(0)
  const markerRef = useRef(null)
  const labelRef = useRef(null)
  const labelPctRef = useRef(null)
  const footPctRef = useRef(null)
  const chipPctRef = useRef(null)
  const topFillRef = useRef(null)
  const chipRef = useRef(null)

  const paint = useCallback((p) => {
    if (markerRef.current) markerRef.current.style.top = `${p * 100}%`
    if (labelRef.current) {
      labelRef.current.style.top = `${p * 100}%`
      labelRef.current.classList.toggle('is-start', p < 0.08)
      labelRef.current.classList.toggle('is-end', p > 0.92)
    }
    if (topFillRef.current) topFillRef.current.style.transform = `scaleX(${p})`
    if (chipRef.current) chipRef.current.classList.toggle('is-on', p > 0.04)
    const text = `${Math.round(p * 100)}%`
    for (const r of [labelPctRef, footPctRef, chipPctRef]) {
      if (r.current && r.current.textContent !== text) r.current.textContent = text
    }
  }, [])

  // 重渲染（换节、展开目录）会把内联样式写回旧值，渲染完再按当前进度刷一遍
  useEffect(() => {
    paint(progressRef.current)
  })

  useEffect(() => {
    let alive = true

    const measure = () => {
      if (!alive) return
      const body = document.querySelector('.post__body:not([hidden])')
      if (!body) return

      const bodyTop = body.getBoundingClientRect().top + window.scrollY
      const height = Math.max(1, body.offsetHeight)

      if (byHeading) {
        // v79：目录必须从「看得见的那份正文」里量。
        // 译文正文是同一页里的另一份 DOM（标题 id 是照译文现生成的，跟中文那份对不上），
        // 原来用 document.getElementById 全局找，拿到的永远是被隐藏的中文那份：
        // 目录一直停在中文、位置全是 0，滚动也就不换节。
        const next = [...body.querySelectorAll('h2, h3')]
          .map((el) => {
            const full = String(el.textContent || '').replace(/\s+/g, ' ').trim()
            return {
              el,
              top: el.getBoundingClientRect().top + window.scrollY - bodyTop,
              full,
            }
          })
          .filter((s) => s.top >= 0)

        marksRef.current = next
        setMarks(next.map((s) => ({ pos: s.top / height, full: s.full })))
      } else {
        marksRef.current = []
        setMarks([])
      }

      bodyRef.current = { top: bodyTop, height }
      tick()
    }

    const tick = () => {
      raf.current = 0
      const body = bodyRef.current
      if (!body) return

      const readY = window.scrollY + window.innerHeight * 0.38
      const p = clamp((readY - body.top) / body.height, 0, 1)
      progressRef.current = p
      paint(p)

      let idx = 0
      marksRef.current.forEach((s, i) => {
        if (s.top <= readY - body.top) idx = i
      })
      if (idx !== activeRef.current) {
        activeRef.current = idx
        setActive(idx)
      }
    }

    const onScroll = () => {
      if (!raf.current) raf.current = window.requestAnimationFrame(tick)
    }
    const onResize = () => measure()

    measure()
    // 首屏不一定就是中文（localStorage 里存着上回选的语言）：语言层在挂载后才切正文，
    // 等这一帧过完再量一次，免得量到马上要被藏起来的那份
    const firstRaf = window.requestAnimationFrame(measure)
    const onLang = () => measure()
    if (document.fonts?.ready) document.fonts.ready.then(measure).catch(() => {})
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    window.addEventListener('yehang:lang-applied', onLang)
    return () => {
      alive = false
      window.cancelAnimationFrame(firstRaf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('yehang:lang-applied', onLang)
      if (raf.current) window.cancelAnimationFrame(raf.current)
    }
  }, [headings, byHeading])

  // 有小标题才有两态：鼠标在正文上收起，离开正文展开
  useEffect(() => {
    if (!byHeading) {
      setExpanded(false)
      return
    }
    if (typeof window === 'undefined') return
    if (window.matchMedia('(hover: none)').matches) return

    const onMove = (event) => {
      const body = document.querySelector('.post__body:not([hidden])')
      if (!body) return
      const rect = body.getBoundingClientRect()
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom
      setExpanded(!inside)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [byHeading])

  // 展开时把当前那一条滚进目录的可视范围
  useEffect(() => {
    if (!expanded) return
    const list = listRef.current
    const item = list?.querySelector('.read-list__item.is-on')
    if (!list || !item) return
    const top = item.offsetTop
    const bottom = top + item.offsetHeight
    if (top < list.scrollTop) list.scrollTop = top - 6
    else if (bottom > list.scrollTop + list.clientHeight) {
      list.scrollTop = bottom - list.clientHeight + 6
    }
  }, [active, expanded])

  const progress = progressRef.current
  const pct = Math.round(progress * 100)
  const text = byHeading ? marks[active]?.full || '' : ''

  function jump(index) {
    const el = marksRef.current[index]?.el
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.22
    window.scrollTo({ top, behavior: 'smooth' })
  }

  return (
    <>
      <aside
        className={`post-side read-rail${byHeading ? '' : ' read-rail--plain'}${expanded ? ' is-expanded' : ''}`}
        aria-label={byHeading ? '阅读进度与目录' : '阅读进度'}
      >
        <div className="read-rail__stage">
          <div className="read-rail__view">
            <span className="read-rail__line" aria-hidden="true" />
            {marks.map((mark, i) => (
              <span key={i} className="read-rail__dot" style={{ top: `${mark.pos * 100}%` }} aria-hidden="true" />
            ))}
            <span className="read-rail__marker" ref={markerRef} style={{ top: `${progress * 100}%` }} aria-hidden="true" />

            {byHeading ? (
              <div
                ref={labelRef}
                className={`read-rail__label${progress < 0.08 ? ' is-start' : progress > 0.92 ? ' is-end' : ''}`}
                style={{ top: `${progress * 100}%` }}
              >
                {text ? <span className="read-rail__text">{text}</span> : null}
                <span className="read-rail__pct" ref={labelPctRef}>
                  {pct}%
                </span>
              </div>
            ) : (
              <div
                ref={labelRef}
                className={`read-rail__readout${progress < 0.08 ? ' is-start' : progress > 0.92 ? ' is-end' : ''}`}
                style={{ top: `${progress * 100}%` }}
              >
                <span className="read-rail__pct" ref={labelPctRef}>
                  {pct}%
                </span>
              </div>
            )}
          </div>

          {byHeading ? (
            <div className="read-rail__panel">
              <div className="read-rail__list" ref={listRef}>
                {marks.map((mark, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`read-list__item${i === active ? ' is-on' : ''}`}
                    onClick={() => jump(i)}
                  >
                    {mark.full}
                  </button>
                ))}
              </div>

              <div className="read-rail__foot">
                <span className="read-rail__pct" ref={footPctRef}>
                  {pct}%
                </span>
              </div>
            </div>
          ) : null}
        </div>

        <div className="read-rail__footer">
          <TopButton />
        </div>
      </aside>

      {/* 手机上右侧栏整根藏掉，进度改成顶边一条细线；桌面上这条不出现 */}
      <div className="read-top" aria-hidden="true">
        <span className="read-top__fill" ref={topFillRef} style={{ transform: `scaleX(${progress})` }} />
      </div>

      {/* 手机右下角那枚小状态（v60）：百分比 + 点一下回顶，滚起来才浮出 */}
      <button
        type="button"
        ref={chipRef}
        className={`read-chip${progress > 0.04 ? ' is-on' : ''}`}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="阅读进度，点一下回到顶部"
      >
        <span className="read-chip__pct" ref={chipPctRef}>
          {pct}%
        </span>
        <span className="read-chip__arrow" aria-hidden="true">
          ↑
        </span>
      </button>
    </>
  )
}
