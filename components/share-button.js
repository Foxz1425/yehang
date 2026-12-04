'use client'

import { useState } from 'react'
import { track } from '../lib/track'

export default function ShareButton({ title }) {
  const [done, setDone] = useState('')

  /**
   * 分享分两步记，别混成一个：
   *   share-open —— 按下「分享」，开始尝试
   *   share-done —— 系统分享操作返回成功，或者链接确实复制进剪贴板
   *
   * 注意 share-done **不代表分享真的送达**：系统面板返回成功只说明这次操作
   * 走完了，对方有没有收到、发到哪个应用里，网页无从知道。
   * 用户在系统面板里点了取消 → 只有 share-open，没有 share-done；
   * 剪贴板被浏览器拒绝 → 只有 share-open。这样「想分享」和「动作完成」能分开看。
   */
  async function share() {
    const url = window.location.href
    track('share-open', { via: navigator.share ? 'native' : 'clipboard' })

    if (navigator.share) {
      try {
        await navigator.share({ title, url })
        track('share-done', { via: 'native' })
        return
      } catch {
        // 取消了，或者系统不让分享：落到复制链接
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setDone('已复制链接')
      window.setTimeout(() => setDone(''), 1600)
      track('share-done', { via: 'clipboard' })
    } catch {
      setDone('复制失败')
    }
  }

  return (
    <button type="button" className="text-share" onClick={share}>
      {done || '分享'}
    </button>
  )
}
