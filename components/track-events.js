'use client'

import { useEffect } from 'react'
import { track, statsAllowed } from '../lib/track'

/**
 * 全站级的点击统计（第二阶段），挂一次。
 *
 * 用事件委托而不是改每个链接：页头和页脚都是服务端组件，
 * 给它们加 onClick 就得把整块变成客户端组件，不值得。
 *
 * 现在只管一件事：点 RSS。
 *  - 页头导航和页脚都指向 /feed.xml，一次委托两边都收得到。
 *  - 只认站内那个地址；阅读器里打开的不算。
 *  - 用捕获阶段，中键 / 新标签页打开也算得上（click 在 target 上仍然会冒泡）。
 */
export default function TrackEvents() {
  useEffect(() => {
    if (!statsAllowed()) return

    const onClick = (event) => {
      // 只跟左键/中键的普通点击；右键菜单、拖拽、组合键拖拽都不算
      if (event.type === 'click' && event.button !== 0 && event.button !== 1) return
      const link = event.target && event.target.closest ? event.target.closest('a[href]') : null
      if (!link) return

      let url
      try {
        url = new URL(link.getAttribute('href'), window.location.origin)
      } catch {
        return
      }
      if (url.origin !== window.location.origin) return

      if (url.pathname === '/feed.xml') {
        track('rss-click', { from: window.location.pathname })
      }
    }

    document.addEventListener('click', onClick, true)
    // 中键打开走 auxclick
    document.addEventListener('auxclick', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('auxclick', onClick, true)
    }
  }, [])

  return null
}
