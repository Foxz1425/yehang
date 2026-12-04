'use client'

import { useEffect, useState } from 'react'

const HOLD = 1800
// 手机上这一笔短一些：纸 300ms 开始分、820ms 收完（additions.css 末尾的 @media 同一条节奏）
const HOLD_MOBILE = 1000
// 纸完全退开的那一刻（和 CSS 里的 delay + duration 对齐）：首页帘子等这一刻再落笔
const CUT = 1360
const CUT_MOBILE = 820

/**
 * 载入：一整张纸从中间开成上下两半，梅色的点先长出来，纸分开时它跟着散掉。
 * 只用 transform / opacity 两个属性，交给合成层跑——之前用遮罩改半径，
 * 每一帧都要重绘整屏，才是最卡的那一环。
 * JS 只负责收尾；系统要求减少动态时这张纸根本不出现。
 *
 * v69：纸退干净的那一刻发 `yehang:unveil`，首页帘子跟着落笔——
 * 早了会撞在 hydration 上（一顿一顿），晚了画布要空一段。
 * 纸整个收走时再发 `yehang:booted`。
 */
export default function LoadVeil() {
  const [done, setDone] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    const mobile = window.matchMedia('(max-width: 720px)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const unveil = () => {
      window.__yehangUnveiled = true
      window.dispatchEvent(new Event('yehang:unveil'))
    }
    const finish = () => {
      root.classList.remove('is-booting')
      setDone(true)
      window.dispatchEvent(new Event('yehang:booted'))
      unveil()
    }
    if (reduced) {
      finish()
      return
    }
    // 纸退干净的那一刻说一声：首页帘子跟着这一刻落笔，就不会有一段空着的画布
    const cutTimer = window.setTimeout(unveil, mobile ? CUT_MOBILE : CUT)
    const timer = window.setTimeout(finish, mobile ? HOLD_MOBILE : HOLD)
    return () => {
      window.clearTimeout(cutTimer)
      window.clearTimeout(timer)
    }
  }, [])

  if (done) return null

  return (
    <div className="veil" aria-hidden="true">
      <span className="veil__half veil__half--up" />
      <span className="veil__half veil__half--down" />
      <span className="veil__dot" />
    </div>
  )
}
