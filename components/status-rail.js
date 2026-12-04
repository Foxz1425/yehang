'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'

/**
 * 右下角那块小状态板：走到哪一节、读了百分之几、一键回顶。
 * 文章页有自己的目录导轨，这里就不再出现，免得两块打架。
 *
 * v76：进度条和百分比不再每帧 setState——滚动时直接改 DOM（宽度 / 文字），
 * React 只在「显示与否」和「换到哪一节」变化时重渲染。标题位置改成提前量好、缓存，
 * 滚动时不再逐个 getBoundingClientRect（每次都逼一次布局）。
 */
export default function StatusRail({ siteName = '夜航' }) {
  const pathname = usePathname() || '/'
  const isArticle = /^\/posts\/[^/]+\/[^/]+$/.test(pathname)
  const [shown, setShown] = useState(false)
  const [now, setNow] = useState('')
  const heads = useRef([])
  const raf = useRef(0)
  const fillRef = useRef(null)
  const pctRef = useRef(null)
  const shownRef = useRef(false)
  const nowRef = useRef('')

  useEffect(() => {
    if (isArticle) return

    const collect = () => {
      heads.current = [...document.querySelectorAll('main h1, main h2')].map((el) => ({
        text: (el.textContent || '').trim(),
        top: el.getBoundingClientRect().top + window.scrollY,
      }))
    }

    const tick = () => {
      raf.current = 0
      const doc = document.documentElement
      const max = Math.max(1, doc.scrollHeight - window.innerHeight)
      const p = Math.min(1, Math.max(0, window.scrollY / max))
      const pct = `${Math.round(p * 100)}%`
      if (fillRef.current && fillRef.current.style.width !== pct) fillRef.current.style.width = pct
      if (pctRef.current && pctRef.current.textContent !== pct) pctRef.current.textContent = pct

      // 贴到底了就别挡页脚：回顶在那种位置也没用
      const nearBottom = max - window.scrollY < 340
      const nextShown = window.scrollY > window.innerHeight * 0.35 && !nearBottom
      if (nextShown !== shownRef.current) {
        shownRef.current = nextShown
        setShown(nextShown)
      }

      let current = heads.current[0]?.text || ''
      const line = window.scrollY + 160
      for (const h of heads.current) {
        if (h.top <= line) current = h.text
      }
      if (current !== nowRef.current) {
        nowRef.current = current
        setNow(current)
      }
    }

    const onScroll = () => {
      if (!raf.current) raf.current = window.requestAnimationFrame(tick)
    }

    // 字体、图片落定、载入动画收尾都会挪动标题的位置，量一次就够，不要每帧量
    let resizeRaf = 0
    const remeasure = () => {
      if (resizeRaf) return
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0
        collect()
        onScroll()
      })
    }

    collect()
    tick()
    // 语言切换后标题文字变了，重新收一遍
    const onLang = () => {
      remeasure()
    }
    let fontsReady = null
    if (document.fonts?.ready) {
      fontsReady = document.fonts.ready.then(remeasure).catch(() => {})
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', remeasure)
    window.addEventListener('yehang:booted', remeasure)
    window.addEventListener('yehang:lang-applied', onLang)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', remeasure)
      window.removeEventListener('yehang:booted', remeasure)
      window.removeEventListener('yehang:lang-applied', onLang)
      if (raf.current) window.cancelAnimationFrame(raf.current)
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf)
    }
  }, [isArticle, pathname])

  if (isArticle) return null

  return (
    <aside className={`rail-status${shown ? ' is-on' : ''}`} aria-hidden={!shown}>
      <p className="rail-status__now">{now || siteName}</p>
      <span className="rail-status__bar" aria-hidden="true">
        <span className="rail-status__fill" ref={fillRef} style={{ width: '0%' }} />
      </span>
      <div className="rail-status__meta">
        <span className="rail-status__pct" ref={pctRef}>
          0%
        </span>
        <button
          type="button"
          className="rail-status__top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <span aria-hidden="true">↑</span> 回到顶部
        </button>
      </div>
    </aside>
  )
}
