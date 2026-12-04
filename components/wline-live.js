'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { dayIn } from '../lib/format'
import { readLang } from '../lib/lang-pref'

/**
 * 写作线的互动（只跑首页这一块，页面其余部分仍是服务端渲染）：
 *
 * 1. 首尾那两个日期：量真实宽度，贴得太近就往第二层错开；月份字放不下时收掉几个
 *    （刻度线不动，时间比例也不动）。
 * 2. 日期与篇名：停在 / 聚焦节点时填进轴下方那块固定高度的纯文字区；
 *    触屏点按只选中、不立刻跳走，篇名本身是链接，由第二次点按进文章。
 * 3. 挤在一起的节点（同一天、或几天内扎堆）：触屏点中其中一颗时，下方把这几篇
 *    一起列成紧凑的文字链接，给用户挑；不挪真实横坐标、不弹窗、不删任何一篇。
 *
 * 不每帧量：字体就绪、窗口变化、切语言、容器尺寸变化时各量一次。
 * 位置与标题都从节点上的 data-* 读（id 是稳定标识），不按标题或数组顺序临时对。
 */

const CLUSTER_GAP = 18 // px：横向离得比这更近的节点，触屏分不开
const TAP_REACH = 30 // px：点按离节点多近算点中
const HOVER_REACH = 18 // px：鼠标离节点多近算停在这一颗上
const MONTH_GAP = 8 // px：月份字之间至少留这么宽
const END_GAP = 6 // px：首尾日期至少留这么宽

const yearFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

function yearOf(value) {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const parts = yearFmt.formatToParts(d)
  return parts.find((p) => p.type === 'year')?.value || ''
}

/** 跨年时把年份写出来：2026年11月9日 / Nov 9, 2026 / 2026년 11월 9일 */
function whenText(item, lang, crossYear) {
  const day = dayIn(item.at, lang)
  if (!day) return ''
  if (!crossYear) return day
  const year = yearOf(item.at)
  if (!year) return day
  if (lang === 'en') return `${day}, ${year}`
  if (lang === 'ko') return `${year}년 ${day}`
  return `${year}年${day}`
}

function titleOf(item, lang) {
  if (lang === 'zh') return item.title
  return item.tr[lang] || item.title
}

function setText(el, text) {
  if (el.textContent !== text) el.textContent = text
}

export default function WritingLineLive() {
  const anchorRef = useRef(null)
  const router = useRouter()

  useEffect(() => {
    const line = anchorRef.current?.closest('.wline')
    if (!line) return
    const detail = line.querySelector('.wline__detail')
    const dotEls = [...line.querySelectorAll('.wline__dot')]
    if (!detail || !dotEls.length) return

    // 滚到眼前才落笔（跟原来的 Reveal 时机一样）：
    // 写作线自己加 is-in，不再整块交给客户端 Reveal 包着——
    // 那样服务端渲染的这一千个点会被序列化进 RSC 两次，首页白白大一倍。
    let reveal = null
    if ('IntersectionObserver' in window) {
      reveal = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              line.classList.add('is-in')
              reveal.disconnect()
            }
          }
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0 }
      )
      reveal.observe(line)
    } else {
      line.classList.add('is-in')
    }

    const section = line.closest('#recent') || line
    const items = dotEls.map((el) => ({
      el,
      id: el.dataset.postId || '',
      at: el.dataset.at || '',
      title: el.dataset.title || '',
      tr: { en: el.dataset.xtEn || '', ja: el.dataset.xtJa || '', ko: el.dataset.xtKo || '' },
      href: el.getAttribute('href') || '',
      cx: 0,
      cy: 0,
    }))
    const byEl = new Map(items.map((item) => [item.el, item]))
    const byId = new Map(items.map((item) => [item.id, item]))
    const crossYear = new Set(items.map((item) => yearOf(item.at)).filter(Boolean)).size > 1
    const coarse = window.matchMedia('(hover: none), (pointer: coarse)')

    let current = { ids: [], id: '', source: '' }
    let frame = 0
    let lastPointerType = ''
    let observer = null

    /* ── 量：只量节点中心，点按与密集判断都用它 ───────────────── */

    const measure = () => {
      for (const item of items) {
        const box = item.el.getBoundingClientRect()
        item.cx = box.left + box.width / 2
        item.cy = box.top + box.height / 2
      }
      // 节点挤在一起时，把各自的可点框收到相邻两颗的中点，
      // 免得后画的那颗把旁边那颗整个盖住（鼠标点歪会点进邻居家）。
      for (const item of items) {
        let gap = Infinity
        for (const other of items) {
          if (other === item) continue
          gap = Math.min(gap, Math.abs(other.cx - item.cx))
        }
        const width = Number.isFinite(gap) ? Math.max(9, Math.min(22.4, gap - 2)) : 22.4
        item.el.style.setProperty('--dot-w', `${width.toFixed(1)}px`)
      }
    }

    /* ── 首尾日期错层、月份字收密度 ─────────────────────────── */

    const layoutStatic = () => {
      line.classList.remove('is-stacked')
      const ends = [...line.querySelectorAll('.wline__end')]
      if (ends.length === 2) {
        const first = ends[0].getBoundingClientRect()
        const last = ends[1].getBoundingClientRect()
        if (first.right + END_GAP > last.left) line.classList.add('is-stacked')
      }

      const months = [...line.querySelectorAll('.wline__month')]
      for (const month of months) month.classList.remove('is-crowded')
      let prevRight = null
      for (const month of months) {
        const box = month.getBoundingClientRect()
        if (!box.width) continue
        if (prevRight != null && box.left < prevRight + MONTH_GAP) {
          month.classList.add('is-crowded')
          continue
        }
        prevRight = box.right
      }
    }

    /* ── 轴下方那块字 ───────────────────────────────────────── */

    const detailLink = (item, lang) => {
      const a = document.createElement('a')
      a.className = 'wline__detail-link'
      a.href = item.href
      a.dataset.postId = item.id

      const date = document.createElement('span')
      date.className = 'wline__detail-date'
      date.textContent = whenText(item, lang, crossYear)

      const sep = document.createElement('span')
      sep.className = 'wline__detail-sep'
      sep.textContent = '·'
      sep.setAttribute('aria-hidden', 'true')

      const title = document.createElement('span')
      title.className = 'wline__detail-title'
      title.textContent = titleOf(item, lang)

      a.append(date, sep, title)
      return a
    }

    const paintDetail = () => {
      const keepFocus = detail.contains(document.activeElement)
        ? document.activeElement.dataset.postId || ''
        : ''
      detail.textContent = ''
      if (!current.ids.length) return

      const lang = readLang()
      const list = current.ids.map((id) => byId.get(id)).filter(Boolean)
      if (!list.length) return

      if (list.length === 1) {
        const row = document.createElement('p')
        row.className = 'wline__detail-row'
        row.appendChild(detailLink(list[0], lang))
        detail.appendChild(row)
      } else {
        const ul = document.createElement('ul')
        ul.className = 'wline__detail-list'
        for (const item of list) {
          const li = document.createElement('li')
          li.appendChild(detailLink(item, lang))
          ul.appendChild(li)
        }
        detail.appendChild(ul)
      }

      if (keepFocus) {
        const again = detail.querySelector(`a[data-post-id="${keepFocus}"]`)
        if (again) again.focus({ preventScroll: true })
      }
    }

    const paintSelection = () => {
      for (const item of items) item.el.classList.toggle('is-selected', item.id === current.id)
    }

    const paintAria = () => {
      const lang = readLang()
      const sep = lang === 'en' || lang === 'ko' ? ', ' : '，'
      for (const item of items) {
        const label = `${titleOf(item, lang)}${sep}${whenText(item, lang, crossYear)}`
        if (item.el.getAttribute('aria-label') !== label) item.el.setAttribute('aria-label', label)
      }
    }

    const show = (list, activeId, source) => {
      current = { ids: list.map((item) => item.id), id: activeId, source }
      paintSelection()
      paintDetail()
    }

    const clear = () => {
      if (!current.ids.length && !current.id) return
      current = { ids: [], id: '', source: '' }
      paintSelection()
      detail.textContent = ''
    }

    const markLinked = (id) => {
      for (const item of items) item.el.classList.toggle('is-linked', Boolean(id) && item.id === id)
    }

    // 停在「最近写的」列表里的某篇上，写作线上对应的那颗点亮一下（v101 就有的联动）
    const onSectionOver = (event) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (target.closest('.wline')) return
      const link = target.closest('a[data-post-id]')
      if (link && section.contains(link)) markLinked(link.dataset.postId || '')
    }

    const onSectionOut = (event) => {
      if (section.contains(event.relatedTarget)) return
      markLinked('')
    }

    /* ── 密集：横向挤在一起的节点一起列出来 ─────────────────── */

    const clusterOf = (item) =>
      items
        .filter((other) => Math.abs(other.cx - item.cx) <= CLUSTER_GAP)
        .sort((a, b) => String(a.at).localeCompare(String(b.at)))

    const nearest = (x, y, reach = TAP_REACH) => {
      let best = null
      for (const item of items) {
        const dist = Math.hypot(x - item.cx, y - item.cy)
        if (!best || dist < best.dist) best = { item, dist }
      }
      return best && best.dist <= reach ? best.item : null
    }

    /* ── 鼠标 / 触屏 / 键盘 ─────────────────────────────────── */

    const pickNearest = (event) => {
      const item = nearest(event.clientX, event.clientY, HOVER_REACH)
      if (item) {
        if (current.id !== item.id || current.source !== 'hover') show([item], item.id, 'hover')
        return
      }
      const active = current.id ? byId.get(current.id) : null
      if (current.source === 'hover' && active) {
        if (Math.hypot(event.clientX - active.cx, event.clientY - active.cy) > HOVER_REACH * 3) clear()
      }
    }

    // 进入这一块时重新量一次（字体、布局变化后的位置都以这次为准）
    const onPointerEnter = (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return
      measure()
    }

    const onPointerMove = (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return
      const target = event.target
      if (!(target instanceof Element)) return
      // 指针在下方详情那几行字上时别抢回来
      if (target.closest('.wline__detail')) return
      if (!target.closest('.wline__plot')) return
      pickNearest(event)
    }

    const onPointerOver = (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return
      const target = event.target
      if (!(target instanceof Element)) return
      if (target.closest('.wline__plot')) {
        pickNearest(event)
        return
      }
      const link = target.closest('a[data-post-id]')
      if (link && section.contains(link)) markLinked(link.dataset.postId || '')
    }

    const onPointerOut = (event) => {
      if (line.contains(event.relatedTarget)) return
      if (section.contains(event.relatedTarget)) {
        if (current.source === 'hover') clear()
        if (!event.relatedTarget?.closest?.('a[data-post-id]')) markLinked('')
        return
      }
      markLinked('')
      if (current.source === 'hover' && !line.contains(document.activeElement)) clear()
    }

    const onFocusIn = (event) => {
      const target = event.target
      if (!(target instanceof Element)) return
      const dot = target.closest('.wline__dot')
      if (!dot) return
      const item = byEl.get(dot)
      if (!item) return
      // 触屏点完之后浏览器顺手给的焦点，别把「这几篇」的列表换回单篇；
      // 键盘过来的焦点（:focus-visible）照常显示。
      if (current.source === 'touch' && lastPointerType && lastPointerType !== 'mouse' && !dot.matches(':focus-visible')) {
        return
      }
      measure()
      show([item], item.id, 'focus')
    }

    const onFocusOut = (event) => {
      if (line.contains(event.relatedTarget)) return
      if (current.source === 'focus') clear()
    }

    const onPointerDown = (event) => {
      lastPointerType = event.pointerType || ''
    }

    const onClick = (event) => {
      const target = event.target
      if (!(target instanceof Element)) return
      // 轴下面那几行是可点的文字，照常走
      if (target.closest('.wline__detail')) return

      const touchy =
        event.pointerType === 'touch' ||
        event.pointerType === 'pen' ||
        (!event.pointerType && coarse.matches) ||
        lastPointerType === 'touch' ||
        lastPointerType === 'pen'
      if (!touchy || event.detail === 0) {
        // 写作线的点是普通 <a>（篇数多时不给每个点建客户端边界），
        // 鼠标普通左键点击在这里转成站内路由，保留原来的无刷新跳转；
        // Ctrl/Cmd/Shift 或中键交给浏览器开新标签。
        const dot = target.closest('.wline__dot')
        if (dot && event.detail > 0 && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
          const href = dot.getAttribute('href')
          if (href) {
            event.preventDefault()
            router.push(href)
          }
        }
        return
      }

      event.preventDefault()
      event.stopPropagation()
      measure()
      // 密集时几颗点的可点框会互相压住：不认浏览器命中的那一颗，直接按触点找最近的
      const hit =
        nearest(event.clientX, event.clientY) || (target.closest('.wline__dot') ? byEl.get(target.closest('.wline__dot')) : null)
      if (!hit) {
        clear()
        return
      }
      const list = clusterOf(hit)
      show(list.length ? list : [hit], hit.id, 'touch')
    }

    const onDocPointerDown = (event) => {
      if (line.contains(event.target)) return
      // 点到写作线外面就收；不因为节点还留着焦点而卡住
      if (current.ids.length) clear()
    }

    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      if (!line.contains(document.activeElement)) return
      clear()
    }

    const onLang = () => {
      paintAria()
      paintDetail()
      schedule()
    }

    const schedule = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        measure()
        layoutStatic()
      })
    }

    paintAria()
    measure()
    layoutStatic()

    line.addEventListener('pointerdown', onPointerDown, true)
    line.addEventListener('pointerenter', onPointerEnter)
    line.addEventListener('pointermove', onPointerMove)
    line.addEventListener('pointerover', onPointerOver)
    line.addEventListener('pointerout', onPointerOut)
    line.addEventListener('focusin', onFocusIn)
    line.addEventListener('focusout', onFocusOut)
    line.addEventListener('click', onClick, true)
    section.addEventListener('pointerover', onSectionOver)
    section.addEventListener('pointerout', onSectionOut)
    window.addEventListener('resize', schedule)
    window.addEventListener('yehang:lang-applied', onLang)
    document.addEventListener('pointerdown', onDocPointerDown)
    document.addEventListener('keydown', onKeyDown)
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(schedule)
      observer.observe(line)
    }
    if (document.fonts?.ready) document.fonts.ready.then(schedule).catch(() => {})

    return () => {
      if (frame) cancelAnimationFrame(frame)
      if (observer) observer.disconnect()
      if (reveal) reveal.disconnect()
      line.removeEventListener('pointerdown', onPointerDown, true)
      line.removeEventListener('pointerenter', onPointerEnter)
      line.removeEventListener('pointermove', onPointerMove)
      line.removeEventListener('pointerover', onPointerOver)
      line.removeEventListener('pointerout', onPointerOut)
      line.removeEventListener('focusin', onFocusIn)
      line.removeEventListener('focusout', onFocusOut)
      line.removeEventListener('click', onClick, true)
      section.removeEventListener('pointerover', onSectionOver)
      section.removeEventListener('pointerout', onSectionOut)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('yehang:lang-applied', onLang)
      document.removeEventListener('pointerdown', onDocPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      for (const item of items) item.el.classList.remove('is-linked', 'is-selected')
      line.classList.remove('is-stacked')
      for (const month of line.querySelectorAll('.wline__month')) month.classList.remove('is-crowded')
      detail.textContent = ''
    }
  }, [router])

  return <span ref={anchorRef} hidden aria-hidden="true" />
}
