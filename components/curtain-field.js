'use client'

import { useEffect, useRef } from 'react'

/* ── 幕布 ────────────────────────────────────────────────────
 * 一整片竖线，上密下疏：每根从顶边出发，往下走的时候向外扩散，
 * 于是上面是一片密的帘子，下面渐渐张开——这就是「一个点在高处」的透视。
 * 线是直的骨架 + 一点点水波；指针经过时，附近几十根线集体让开。
 *   LINES  帘子有多密（窄屏减半）
 *   OPEN   底边相对顶边张开多少倍
 *   WAVE   波的幅度
 */
const LINES = 132
const LINES_NARROW = 56
const OPEN = 1.14
const WAVE = 9
const STEP = 13

export default function CurtainField({ className = '' }) {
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
    let w = 1
    let h = 1
    let dpr = 1
    let visible = true
    let progress = 0
    let started = 0
    let narrow = false
    // 手机上先等纸收走、字也到位再落笔（v69）：这一笔正好撞上 hydration
    // 和换字那次重排的话，看着一顿一顿的；等一等，笔就顺了。
    let gated = coarse && !reduced
    const GROW = coarse ? 950 : 1350

    // 指针：x/y 跟着走，energy 是「被搅动了多少」
    const ptr = { tx: -9999, ty: -9999, x: -9999, y: -9999, energy: 0 }

    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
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
      dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.2 : 1.5)
      narrow = w < 640
      const bw = Math.round(w * dpr)
      const bh = Math.round(h * dpr)
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw
        canvas.height = bh
      }
      theme = readTheme()
    }

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.lineWidth = 1

      const count = narrow ? LINES_NARROW : LINES
      const cx = w * 0.5
      const inkBase = theme.dark ? 0.19 : 0.15
      const plumBase = theme.dark ? 0.42 : 0.36
      const limit = h * Math.min(1, progress)

      for (let i = 0; i < count; i += 1) {
        const p = (i + 0.5) / count
        const xt = p * w
        const xb = cx + (xt - cx) * OPEN
        const isAccent = i % 19 === 9

        // 每根线自己的相位，看起来才不像印刷网
        const ph = i * 1.37 + t * 0.008
        const amp = WAVE * (0.55 + 0.45 * Math.sin(i * 0.73))

        ctx.strokeStyle = isAccent ? theme.accent : theme.ink
        ctx.globalAlpha = isAccent ? plumBase : inkBase * (0.82 + 0.18 * Math.sin(i * 0.9 + t * 0.006))
        ctx.lineWidth = isAccent ? 1.15 : 1

        ctx.beginPath()
        let drawing = false
        for (let y = 0; y <= Math.min(limit, h); y += STEP) {
          const k = y / h
          let x = xt + (xb - xt) * k
          // 越往下波越大：顶上是一条条直线，落到近处才化开
          x += Math.sin(k * Math.PI * 1.35 + ph) * amp * k
          x += Math.sin(k * Math.PI * 3.1 - ph * 0.6) * amp * 0.35 * k

          // 指针把附近的线推开
          if (ptr.energy > 0.01) {
            const dx = x - ptr.x
            const dy = y - ptr.y
            const d = Math.hypot(dx, dy) || 1
            if (d < 260) {
              const f = (1 - d / 260) ** 2 * ptr.energy
              x += (dx / d) * f * 26
            }
          }

          if (!drawing) {
            ctx.moveTo(x, y)
            drawing = true
          } else {
            ctx.lineTo(x, y)
          }
        }
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }

    let skip = 0

    function frame(now) {
      raf = window.requestAnimationFrame(frame)
      t += 1
      // 30fps 就够：这些线只是慢慢晃，多画一倍帧数只会卡
      skip = (skip + 1) % 2
      if (skip) return

      if (!started) started = now
      const q = Math.min(1, (now - started) / GROW)
      progress = 1 - (1 - q) ** 3

      if (ptr.tx > -9000) {
        const nx = ptr.x < -9000 ? ptr.tx : ptr.x + (ptr.tx - ptr.x) * 0.18
        const ny = ptr.y < -9000 ? ptr.ty : ptr.y + (ptr.ty - ptr.y) * 0.18
        ptr.x = nx
        ptr.y = ny
        ptr.energy += (1 - ptr.energy) * 0.1
      } else {
        ptr.energy *= 0.88
        if (ptr.energy < 0.02) {
          ptr.energy = 0
          ptr.x = -9999
          ptr.y = -9999
        }
      }

      draw()
    }

    function start() {
      if (raf || reduced || gated) return
      raf = window.requestAnimationFrame(frame)
    }

    function ungate() {
      if (!gated) return
      gated = false
      if (visible && !document.hidden) start()
    }

    function stop() {
      if (!raf) return
      window.cancelAnimationFrame(raf)
      raf = 0
    }

    function onPointer(e) {
      if (coarse) return
      const rect = canvas.getBoundingClientRect()
      ptr.tx = e.clientX - rect.left
      ptr.ty = e.clientY - rect.top
      if (ptr.x < -9000) {
        ptr.x = ptr.tx
        ptr.y = ptr.ty
      }
    }

    function onLeave() {
      ptr.tx = -9999
      ptr.ty = -9999
    }

    function onResize() {
      measure()
      if (reduced) draw()
    }

    measure()
    if (reduced) {
      progress = 1
      draw()
    } else if (gated) {
      // 等纸退干净再落笔（和载入那一刻对齐）：早了撞 hydration，晚了画布空一段。
      // 客户端换页回来时不会再有纸，直接落笔。
      if (window.__yehangUnveiled) {
        ungate()
      } else {
        window.addEventListener('yehang:unveil', ungate, { once: true })
        window.setTimeout(ungate, 2400) // 兜底：纸那边要是没跑起来，也别一直空着
      }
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
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVis)
    document.addEventListener('themechange', onResize)

    return () => {
      stop()
      io.disconnect()
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVis)
      document.removeEventListener('themechange', onResize)
    }
  }, [])

  return <canvas ref={ref} className={className} aria-hidden="true" />
}
