'use client'

import { useEffect, useRef } from 'react'

/**
 * 迭代页那条竖轴（v66）。
 * - 起止按「55% 视口线扫过列表」算，并且保证滚到页面底时一定走满；
 * - 梅点带惯性：滚起来被拖着走，停下回弹；移动时放大一点；
 * - 走过的节点点亮（梅色 + 弹一下），不是一直灰着。
 */
export default function LogRail() {
  const fillRef = useRef(null)

  useEffect(() => {
    const rail = fillRef.current?.parentElement
    const list = document.querySelector('.log-list')
    if (!rail || !list) return

    const items = [...document.querySelectorAll('.log-item')]
    let raf = 0
    let target = 0
    let shown = 0
    let settle = 0
    let itemTops = []
    let fit = null

    const measure = () => {
      const doc = document.documentElement
      const listTop = list.getBoundingClientRect().top + window.scrollY
      const listH = Math.max(1, list.offsetHeight)
      const line = window.innerHeight * 0.55
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight)

      // v84：竖轴只画在第一个点和最后一个点之间——
      // 原来上下各留 2.1rem，线会从第一个点上方探出一截、最后一个点下方又拖一段，
      // 看着像线没对齐（用户截图指的就是这两截）。点的 top 在 CSS 里是 2.6rem、直径 5px。
      // 位置用 offsetTop 算，不用 getBoundingClientRect：入场动画的 transform 会让 rect 飘。
      const rem = parseFloat(getComputedStyle(doc).fontSize) || 16
      const dotTop = 2.6 * rem
      const first = items[0]
      const last = items[items.length - 1]
      if (first && last) {
        const top = list.offsetTop + first.offsetTop + dotTop
        const bottom = list.offsetTop + last.offsetTop + dotTop + 5
        if (!fit || fit.top !== top || fit.bottom !== bottom) {
          rail.style.top = `${top}px`
          rail.style.height = `${Math.max(1, bottom - top)}px`
          rail.style.bottom = 'auto'
          fit = { top, bottom }
        }
      }

      // 起点：列表顶碰到那条线；终点：列表底碰到那条线，但不能超过页面能滚到的地方
      const from = listTop - line
      const to = Math.min(listTop + listH - line, maxScroll)
      target = to > from ? Math.min(1, Math.max(0, (window.scrollY - from) / (to - from))) : 0

      const base = first ? first.offsetTop : 0
      itemTops = items.map((el) => el.offsetTop - base)
    }

    const glide = () => {
      raf = 0
      const railH = Math.max(1, rail.offsetHeight)
      const delta = target - shown
      shown += delta * 0.16
      if (Math.abs(delta) < 0.0005) shown = target

      if (fillRef.current) fillRef.current.style.transform = `scaleY(${shown})`

      const edge = shown * railH + 4
      items.forEach((el, i) => {
        const past = itemTops[i] <= edge
        if (past !== el.classList.contains('is-past')) el.classList.toggle('is-past', past)
      })

      if (shown !== target || settle++ < 20) raf = window.requestAnimationFrame(glide)
    }

    const kick = () => {
      settle = 0
      if (!raf) raf = window.requestAnimationFrame(glide)
    }

    const onScroll = () => {
      measure()
      kick()
    }

    measure()
    shown = target
    kick()
    // 字体落定 / 挂载后一帧再量一次：轴的长度按两端的点算，
    // 字一换行、列表高度变了，轴就得跟着重算（v84）
    const sync = () => {
      measure()
      kick()
    }
    const firstRaf = window.requestAnimationFrame(sync)
    if (document.fonts?.ready) document.fonts.ready.then(sync).catch(() => {})
    // 字换行之后列表会再长一点，rAF / fonts.ready 都可能早于这一次重排；
    // 盯住列表尺寸，长高了就把轴的两端重新对到点上（v84）
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            measure()
            kick()
          })
        : null
    if (ro) {
      ro.observe(list)
      // 页头那行字换行也会把列表整体往下推，列表自己的尺寸不一定变；
      // 盯 body 才能接住这种「位置变了、高度没变」的重排
      ro.observe(document.body)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.cancelAnimationFrame(firstRaf)
      if (ro) ro.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) window.cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div className="log-rail" aria-hidden="true">
      <span className="log-rail__fill" ref={fillRef} />
    </div>
  )
}
