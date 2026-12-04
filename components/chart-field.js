'use client'

import { useEffect, useRef } from 'react'

const GAP = 26 // 线距：等距，刻出来的一样（窄屏会密一些）
const GAP_NARROW = 13
const STEP = 13 // 采样步长
const REACH = 320 // 指针推力半径
const FEATHER = 46 // 绕过标题的过渡带
const NARROW = 620 // 比这个窄就算「窄屏」，线加密、绕字的空当收紧
const RIPPLE_TTL = 1700
const RIPPLE_MAX = 5

/* 手感四个数：
 *   follow  指针的追随速度（越小越黏，越大越跟手）
 *   push    指针把线推开的力度
 *   drag    指针移动时「带起」线的比例（尾巴的来源）
 *   relax   指针离开后水流回落的快慢
 */
const FOLLOW = 0.2
const PUSH = 44
const DRAG = 1.45
const RELAX = 0.88

/**
 * 海图：一整片等距横线。规矩是外观，动是它的本性。
 * 线会绕开标题（字是岛）、被指针推开（镜头一样的水面）、随滚动起伏、点击荡开一圈。
 * 指针不是「半径内位移」的硬场，而是带惯性的一团水：追得慢半拍、动起来拖出尾迹、离开后慢慢回弹。
 * 只在可见时跑 rAF；动效被禁止时画一张静止的图。
 */
export default function ChartField({ avoid = '', className = '' }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const coarse = window.matchMedia('(pointer: coarse)').matches

    let raf = 0
    let t = 0
    let surge = 0
    let w = 1
    let h = 1
    let dpr = 1
    let progress = 0
    let started = 0
    let visible = true
    let boxes = []
    let gapPx = GAP
    let reachPx = REACH
    let featherPx = FEATHER
    // 滚动透视：往下滑的时候，整片线朝页头那个焦点收拢，像被人按着往下潜
    let zoom = 0
    let zoomTarget = 0

    // 指针：tx/ty 是真实位置，x/y 是平滑追上去的位置，energy 是「水被搅动了多少」
    const ptr = {
      tx: -9999,
      ty: -9999,
      x: -9999,
      y: -9999,
      vx: 0,
      vy: 0,
      energy: 0,
      inside: false,
    }
    const trail = []
    const ripples = []

    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)

    function addTrail() {
      trail.push({ x: ptr.x, y: ptr.y, e: ptr.energy })
      if (trail.length > 6) trail.shift()
    }

    const readTheme = () => {
      const s = getComputedStyle(document.documentElement)
      return {
        ink: s.getPropertyValue('--ink').trim() || '#1b1916',
        accent: s.getPropertyValue('--accent').trim() || '#a8475a',
        dark: document.documentElement.getAttribute('data-theme') === 'dark',
      }
    }
    let theme = readTheme()

    function measure() {
      const rect = canvas.getBoundingClientRect()
      w = Math.max(1, Math.round(rect.width))
      h = Math.max(1, Math.round(rect.height))
      const narrow = w < NARROW
      gapPx = narrow ? GAP_NARROW : GAP
      reachPx = narrow ? REACH * 0.55 : REACH
      featherPx = narrow ? FEATHER * 0.45 : FEATHER
      dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.3 : 1.75)
      const bw = Math.round(w * dpr)
      const bh = Math.round(h * dpr)
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw
        canvas.height = bh
      }
      boxes = []
      if (avoid) {
        for (const el of document.querySelectorAll(avoid)) {
          // 只取文字节点自己的矩形：块级元素的外框不算，否则会掏出一整个方块
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
          let pushed = 0
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (!node.nodeValue || !node.nodeValue.trim()) continue
            const range = document.createRange()
            range.selectNodeContents(node)
            for (const r of range.getClientRects()) {
              if (r.width < 6 || r.height < 8) continue
              boxes.push({
                x: r.left - rect.left,
                y: r.top - rect.top,
                w: r.width,
                h: r.height,
              })
              pushed += 1
            }
          }
          if (!pushed) {
            const b = el.getBoundingClientRect()
            if (b.width >= 20 && b.height >= 10) {
              boxes.push({ x: b.left - rect.left, y: b.top - rect.top, w: b.width, h: b.height })
            }
          }
        }
      }
      theme = readTheme()
    }

    function rippleOffset(x, y, now) {
      let out = 0
      for (const r of ripples) {
        const age = now - r.t
        if (age < 0 || age > RIPPLE_TTL) continue
        const radius = 8 + age * 0.42
        const d = Math.hypot(x - r.x, y - r.y)
        const band = 70
        const k = Math.exp(-((d - radius) * (d - radius)) / (band * band))
        if (k < 0.01) continue
        out += k * Math.sin(d * 0.045 - age * 0.011) * r.power
      }
      return out
    }

    /** 指针那一团水对某一点的位移：返回 [竖向, 横向] */
    function waterField(x, baseY) {
      let oy = 0
      let ox = 0
      if (ptr.energy < 0.01) return [0, 0]

      const dx = x - ptr.x
      const dy = baseY - ptr.y
      const d = Math.hypot(dx, dy) || 1

      if (d < reachPx) {
        const f = (1 - d / reachPx) ** 2 * ptr.energy
        const ny = dy / d
        const nx = dx / d
        // tanh 让过零点平滑：线从指针下方掠过时不会「啪」地翻个面
        oy += f * PUSH * Math.tanh(ny * 2.4)
        ox += f * 9 * Math.tanh(nx * 2.2)
        // 被拖着走：竖向速度把线带起来，形成尾巴
        oy += f * clamp(ptr.vy * DRAG, -16, 16)
        ox += f * clamp(ptr.vx * DRAG * 0.5, -12, 12)
      }

      // 尾迹：几帧之前的指针，弱一些，让动起来的线有方向感
      for (let k = 0; k < trail.length; k += 1) {
        const p = trail[k]
        const tx = x - p.x
        const ty = baseY - p.y
        const td = Math.hypot(tx, ty) || 1
        if (td > reachPx * 0.8) continue
        const tf = (1 - td / (reachPx * 0.8)) ** 2 * p.e * 0.22
        oy += tf * PUSH * Math.tanh((ty / td) * 2.2)
        ox += tf * 6 * Math.tanh((tx / td) * 2)
      }

      return [oy, ox]
    }

    function draw(now) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      const cols = Math.ceil(w / STEP) + 1
      // 线距会极慢地呼吸：规矩的线，也不肯完全不动
      const gap = gapPx + Math.sin(t * 0.0021) * 1.6
      const rows = Math.ceil(h / gap) + 1
      const limit = w * progress
      const drift = surge * 0.55
      // 滚动时整片线被横向甩一下，再弹回来
      const driftX = surge * 0.5
      // 透视的焦点：页头偏上的那一点，所有线向它收
      const fx = w * 0.5
      const fy = h * 0.06
      const z = zoom

      ctx.lineWidth = 1
      ctx.lineCap = 'butt'

      for (let i = 0; i < rows; i += 1) {
        const baseY = i * gap + gap * 0.5
        const isAccent = i % 7 === 3
        ctx.strokeStyle = isAccent ? theme.accent : theme.ink
        const topFade = Math.min(1, Math.max(0, baseY / 56))
        const bottomFade = Math.min(1, Math.max(0, (h - baseY) / 72))
        const edgeFade = Math.min(topFade, bottomFade)
        ctx.globalAlpha =
          (isAccent
            ? theme.dark
              ? 0.52
              : 0.44
            : theme.dark
              ? 0.17
              : 0.12) * edgeFade
        if (isAccent) ctx.lineWidth = 1.2
        else ctx.lineWidth = 1

        ctx.beginPath()
        let drawing = false

        for (let c = 0; c < cols; c += 1) {
          const x = c * STEP
          if (x > limit) break

          // 透视：整片线朝焦点收拢，边缘再往上翘一点，像一张被按下去的海图
          const dy0 = baseY - fy
          const dxn = (x - fx) / (w * 0.5)
          const wx = fx + (x - fx) * (1 - 0.24 * z)
          let y = fy + dy0 * (1 - 0.68 * z)
          y += z * 150 * dxn * dxn * (0.2 + Math.min(1, Math.max(0, dy0 / h)))
          y += z * 26 * dxn

          // 缓慢的涌：两条不同频率的波，相位按行错开
          y += drift
          y += Math.sin(x * 0.0043 + t * 0.00034 + i * 0.52) * 9
          y += Math.sin(x * 0.0112 - t * 0.00071 + i * 0.91) * 4.2

          let xo = 0

          // 指针：把线推开，像看进水里
          if (!coarse) {
            const [oy, ox] = waterField(x, baseY)
            y += oy
            xo += ox
          }

          // 涟漪：点击与快速划过留下的圈
          if (ripples.length) y += rippleOffset(x, y, now)

          // 字是岛：绕开、并断开
          let skip = false
          for (let b = 0; b < boxes.length; b += 1) {
            const box = boxes[b]
            const pad = 12
            if (
              wx > box.x - pad &&
              wx < box.x + box.w + pad &&
              y > box.y - pad &&
              y < box.y + box.h + pad
            ) {
              skip = true
              break
            }
            const cx = Math.min(Math.max(wx, box.x), box.x + box.w)
            const cy = Math.min(Math.max(y, box.y), box.y + box.h)
            const dist = Math.hypot(wx - cx, y - cy)
            if (dist < featherPx) {
              const f = (1 - dist / featherPx) ** 2
              const side = y >= box.y + box.h / 2 ? 1 : -1
              y += side * f * 46
            }
          }

          if (skip) {
            drawing = false
            continue
          }

          const px = wx + driftX + xo
          if (!drawing) {
            ctx.moveTo(px, y)
            drawing = true
          } else {
            ctx.lineTo(px, y)
          }
        }
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }

    function stepPointer() {
      if (coarse) return
      // 追踪目标（真实指针位置），带惯性
      if (ptr.tx < -9000) {
        // 指针已离开：水慢慢平回去
        ptr.energy *= RELAX
        ptr.vx *= 0.82
        ptr.vy *= 0.82
        if (ptr.energy < 0.02) {
          ptr.energy = 0
          ptr.x = -9999
          ptr.y = -9999
          trail.length = 0
        }
        return
      }
      const nx = ptr.x < -9000 ? ptr.tx : ptr.x + (ptr.tx - ptr.x) * FOLLOW
      const ny = ptr.y < -9000 ? ptr.ty : ptr.y + (ptr.ty - ptr.y) * FOLLOW
      ptr.vx = nx - ptr.x
      ptr.vy = ny - ptr.y
      ptr.x = nx
      ptr.y = ny
      ptr.energy += (1 - ptr.energy) * 0.14
      addTrail()
    }

    function frame(now) {
      t += 1
      surge *= 0.9
      if (surge < 0.01) surge = 0
      // 透视跟着滚动走，慢半拍地追上目标值
      zoom += (zoomTarget - zoom) * 0.12

      // 不再每 6 帧量一次：那次量要跑 TreeWalker + 每个文字节点 getClientRects，
      // 一秒十次，手机上就是白掉帧。改成 ResizeObserver + 字体就绪时补量（v68）。

      if (progress < 1) {
        if (!started) started = now
        const p = Math.min(1, (now - started) / 1150)
        progress = 1 - (1 - p) ** 3
      }

      stepPointer()

      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        if (now - ripples[i].t > RIPPLE_TTL) ripples.splice(i, 1)
      }

      draw(now)
      raf = window.requestAnimationFrame(frame)
    }

    function start() {
      if (raf || reduced) return
      raf = window.requestAnimationFrame(frame)
    }

    function stop() {
      if (!raf) return
      window.cancelAnimationFrame(raf)
      raf = 0
    }

    function onPointer(e) {
      const rect = canvas.getBoundingClientRect()
      ptr.tx = e.clientX - rect.left
      ptr.ty = e.clientY - rect.top
      if (ptr.x < -9000) {
        // 第一次进入：直接落到指针上，别从画面外飞过来
        ptr.x = ptr.tx
        ptr.y = ptr.ty
        trail.length = 0
      }
      const speed = Math.hypot(ptr.tx - ptr.x, ptr.ty - ptr.y)
      if (speed > 30 && !reduced) {
        ripples.push({
          x: ptr.tx,
          y: ptr.ty,
          t: performance.now(),
          power: Math.min(1.4, 0.3 + speed / 110),
        })
        if (ripples.length > RIPPLE_MAX) ripples.shift()
      }
    }

    function onLeave() {
      ptr.tx = -9999
      ptr.ty = -9999
    }

    function onDown(e) {
      if (reduced) return
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return
      ripples.push({ x, y, t: performance.now(), power: 1.4 })
      if (ripples.length > RIPPLE_MAX) ripples.shift()
      // 点一下，水被按下去：给指针一团能量
      if (ptr.tx > -9000) ptr.energy = Math.min(1.2, ptr.energy + 0.35)
    }

    function onScroll() {
      surge = Math.min(46, surge + Math.abs(window.scrollY - (onScroll.last || window.scrollY)) * 0.6)
      onScroll.last = window.scrollY
      // 页头被卷走多少，就收多少：滑到视口外时 z=1
      const rect = canvas.getBoundingClientRect()
      zoomTarget = clamp(-rect.top / (Math.max(1, rect.height) * 0.58), 0, 1)
    }

    function onResize() {
      measure()
      if (reduced) draw(performance.now())
    }

    measure()
    onScroll()

    // 字换上来之后标题的宽度会变，绕字的那些框要重量一次。
    // 原来靠「每 6 帧量一次」兜着，v68 换成这两笔：字体就绪 + 尺寸真的变了。
    const remeasure = () => {
      measure()
      if (reduced) draw(performance.now())
    }
    if (document.fonts?.ready) document.fonts.ready.then(remeasure).catch(() => {})
    setTimeout(remeasure, 1500)

    let ro = null
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(remeasure)
      ro.observe(canvas)
    }

    if (reduced) {
      progress = 1
      draw(performance.now())
    } else {
      start()
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible = entry.isIntersecting
        if (visible && !document.hidden) start()
        else stop()
      },
      { rootMargin: '120px' }
    )
    io.observe(canvas)

    const onVis = () => {
      if (document.hidden) stop()
      else if (visible) start()
    }

    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('pointerleave', onLeave)
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVis)
    document.addEventListener('themechange', onResize)

    return () => {
      stop()
      io.disconnect()
      if (ro) ro.disconnect()
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVis)
      document.removeEventListener('themechange', onResize)
    }
  }, [avoid])

  return <canvas ref={ref} className={className} aria-hidden="true" />
}
