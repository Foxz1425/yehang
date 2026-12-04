'use client'

import { useEffect } from 'react'
import { track, statsAllowed } from '../lib/track'

/**
 * 正文阅读进度（第二阶段）。
 *
 * 口径（这是估算，不是「真的读完了」）：
 *   read-50 / read-90 = 正文滚动深度到 50% / 90% 的估算，**不代表读到了最后一行**。
 *   报告里写「滚动深度 ≥90%」，不写「读完」。
 *
 * 什么时候不算数：
 *   - 必须真的滚过（`hasScrolled`）才算：一篇短文刚打开就整屏可见，
 *     滚动深度天然是 100%，没有信息量。短文也要读者真的动了页面才记一笔。
 *   - 每篇文章每次挂载只发一次（`fired`），同一篇来回切语言、转屏、重排都不会重复。
 *   - 只在**当前看得见的**那份正文上量（`.post__body:not([hidden])`）。
 *     切了语言以后旧的那份 `[hidden]` 还在 DOM 里、还连着，
 *     所以不能缓存元素——每次量都要重新找当前可见的那份（第二阶段收尾修）。
 *   - 文章之间跳转：组件按 slug 重新挂载，计数归零，不会把上一篇的 90% 带到下一篇。
 *   - 返回：如果浏览器从 bfcache 还原，页面没有重新挂载，就不会重复发。
 *
 * 只看、不发：这里不发 pageview，Umami 自己会发。
 * 站长的机器 / DNT / 自动化：statsAllowed() 里直接丢掉。
 */

const BODY = '.post__body:not([hidden])'
const THRESHOLDS = [50, 90]

export default function ReadDepth({ slug = '' }) {
  useEffect(() => {
    if (!statsAllowed()) return

    const fired = new Set()
    let hasScrolled = false
    let raf = 0
    let alive = true

    const fire = (mark) => {
      if (fired.has(mark)) return
      fired.add(mark)
      // 事件名已经说明深度，不再带 depth 字段（最小必要数据）
      track(`read-${mark}`)
    }

    const measure = () => {
      raf = 0
      if (!alive || !hasScrolled) return

      // 每次都重新找「当前看得见的那份正文」：切语言时可见元素会换人
      const el = document.querySelector(BODY)
      if (!el) return

      const rect = el.getBoundingClientRect()
      const height = el.offsetHeight || rect.height
      if (!height) return

      // 视口底边扫过了正文多少
      const seen = window.innerHeight - rect.top
      const ratio = Math.max(0, Math.min(1, seen / height))
      for (const mark of THRESHOLDS) if (ratio * 100 >= mark) fire(mark)
    }

    const onScroll = () => {
      hasScrolled = true
      if (!raf) raf = requestAnimationFrame(measure)
    }

    const remeasure = () => {
      if (!raf) raf = requestAnimationFrame(measure)
    }

    // 换语言 / 字体换行 / 转屏都会改变正文高度；切换后重新量，
    // 但只有已经滚动过才可能记数（不会因为切语言凭空多一条 90%）。
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', remeasure, { passive: true })
    window.addEventListener('yehang:lang-applied', remeasure)
    window.addEventListener('yehang:lang-reapply', remeasure)
    document.addEventListener('visibilitychange', remeasure)

    // 首帧先量一次（只把位置记住；hasScrolled 还是 false，不会发）
    remeasure()

    return () => {
      alive = false
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', remeasure)
      window.removeEventListener('yehang:lang-applied', remeasure)
      window.removeEventListener('yehang:lang-reapply', remeasure)
      document.removeEventListener('visibilitychange', remeasure)
    }
  }, [slug])

  return null
}
