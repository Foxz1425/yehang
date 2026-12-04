'use client'

import { useEffect, useRef, useState } from 'react'

// 全局共享IntersectionObserver，减少重复创建导致的性能开销
let sharedObserver = null
const observedElements = new WeakMap()

function getSharedObserver(callback) {
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const cb = observedElements.get(entry.target)
          if (cb && entry.isIntersecting) {
            cb(entry)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0 }
    )
  }
  return sharedObserver
}

/**
 * 滚动到视口时入场。
 * variant='wipe' 时是从左往右的一道擦除（剪辑路径），像字被写出来；
 * 默认是上移淡入。两者都是 expo.out 曲线，进来得快、收得稳。
 * 提前 12% 触发，别让读者看到"还没开始动"的空档。
 */
export default function Reveal({
  children,
  delay = 0,
  as: Tag = 'div',
  className = '',
  variant = '',
  dataForeign,
}) {
  const ref = useRef(null)
  const [shown, setShown] = useState(false)
  const delayMs = delay * 1000

  useEffect(() => {
    const el = ref.current
    if (!el) return

    if (!('IntersectionObserver' in window)) {
      setShown(true)
      return
    }

    const io = getSharedObserver()

    // 使用 requestIdleCallback 延迟状态更新，避免同帧多个更新
    let idleTask = null

    observedElements.set(el, (entry) => {
      if (idleTask) cancelIdleCallback(idleTask)

      if ('requestIdleCallback' in window) {
        idleTask = requestIdleCallback(
          () => {
            setShown(true)
            io.unobserve(el)
            observedElements.delete(el)
          },
          { timeout: 50 } // 50ms 后必须执行
        )
      } else {
        // 回退到 setTimeout
        setTimeout(() => {
          setShown(true)
          io.unobserve(el)
          observedElements.delete(el)
        }, 0)
      }
    })

    io.observe(el)
    return () => {
      if (idleTask) cancelIdleCallback(idleTask)
      io.unobserve(el)
      observedElements.delete(el)
    }
  }, [])

  const kind = variant ? ` reveal--${variant}` : ''

  return (
    <Tag
      ref={ref}
      className={`reveal${kind} ${shown ? 'is-in' : ''} ${className}`.trim()}
      style={{ '--reveal-delay': `${delayMs}ms` }}
      {...(dataForeign ? { 'data-foreign': '1' } : {})}
    >
      {children}
    </Tag>
  )
}
