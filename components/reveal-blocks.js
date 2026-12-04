'use client'

import { useEffect, useRef } from 'react'

/**
 * 正文逐块入场：给注入的 HTML 子元素依次加 .rv，进入视口时点亮。
 * 拒绝动效时直接全部可见。
 */
export default function RevealBlocks({ html, className = 'prose' }) {
  const ref = useRef(null)

  useEffect(() => {
    const root = ref.current
    if (!root) return

    const kids = Array.from(root.children)
    if (!kids.length) return

    if (
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      kids.forEach((k) => k.classList.add('rv', 'on'))
      return
    }

    kids.forEach((k, i) => {
      k.classList.add('rv')
      k.style.setProperty('--d', `${Math.min(i, 14) * 0.045}s`)
    })

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('on')
            io.unobserve(entry.target)
          }
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.05 }
    )

    kids.forEach((k) => io.observe(k))
    return () => io.disconnect()
  }, [html])

  return <div ref={ref} className={className} dangerouslySetInnerHTML={{ __html: html }} />
}
