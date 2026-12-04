'use client'

import { useEffect } from 'react'

/**
 * 访问统计（Umami，可选）。
 *
 * 默认关闭：只有 site.config.json 里同时给了 scriptUrl 与 siteId 才会加载。
 * 不接统计的站，页面里不会出现任何第三方脚本，也不会有 /stats 请求。
 */

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']
const DROP_PREFIXES = ['/admin', '/api', '/proxy', '/render', '/stats']
const BAD_REFERRER = /(^|\.)weixin110\.qq\.com$/i

let siteName = ''

/**
 * 发出去之前的最后一道：只留 utm_*，去掉完整 URL / 来源 query / 邮箱；
 * 文章页的标题固定用中文底稿，避免同篇因为语言不同被拆成多条。
 * 返回 null = 这次不发。
 */
function beforeSend(type, payload) {
  if (!payload) return payload
  const isEvent = Boolean(payload.name)

  try {
    const u = new URL(payload.url || window.location.href, window.location.origin)
    if (DROP_PREFIXES.some((p) => u.pathname === p || u.pathname.startsWith(p + '/'))) return null
    if (u.pathname === '/privacy') return null
    if (document.querySelector('.gone__code')?.textContent?.trim() === '404') return null

    const keep = new URLSearchParams()
    for (const k of UTM_KEYS) {
      const v = (u.searchParams.get(k) || '').trim().slice(0, 100)
      if (v && !v.includes('@')) keep.set(k, v)
    }
    u.search = keep.toString()
    u.hash = ''
    payload.url = u.toString()
    payload.hostname = u.hostname

    let ref = String(payload.referrer || '')
    if (ref) {
      const r = new URL(ref, window.location.origin)
      if (r.origin === window.location.origin || BAD_REFERRER.test(r.hostname)) ref = ''
      else ref = (r.origin + r.pathname).slice(0, 500)
    }
    payload.referrer = ref

    // 标题只有页面浏览才有；事件那条不塞 title
    if (!isEvent) {
      const isPost = /^\/posts\/[^/]+\/[^/]+\/?$/.test(u.pathname)
      if (isPost) {
        const h1 = document.querySelector('h1.post__title[data-t-zh]')
        const zh = h1 && h1.getAttribute('data-t-zh')
        if (zh) payload.title = siteName ? `${zh} · ${siteName}` : zh
      }
    }
  } catch {
    return payload
  }
  return payload
}

export default function SiteStats({ scriptUrl = '', siteId = '', siteName: name = '' }) {
  useEffect(() => {
    siteName = name
    if (!scriptUrl || !siteId) return
    if (window.__yhStatsLoaded || window.__yhStatsLoading) return
    if (document.getElementById('yh-stats-script')) return
    if (navigator.webdriver) return

    const dnt = navigator.doNotTrack || window.doNotTrack
    if (dnt === '1' || dnt === 'yes') return

    try {
      if (window.localStorage.getItem('umami.disabled') === '1') return
    } catch {
      /* 隐私模式禁 localStorage 时照常加载，Umami 自己会降级 */
    }

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(siteId)) return

    window.yehangBeforeSend = beforeSend
    window.__yhStatsLoading = true

    const s = document.createElement('script')
    s.id = 'yh-stats-script'
    s.async = true
    s.src = scriptUrl
    s.dataset.websiteId = siteId
    s.dataset.domains = window.location.hostname
    s.dataset.doNotTrack = 'true'
    s.dataset.excludeHash = 'true'
    s.dataset.beforeSend = 'yehangBeforeSend'
    s.dataset.performance = 'false'
    s.addEventListener('load', () => {
      window.__yhStatsLoaded = true
      window.__yhStatsLoading = false
      try {
        window.dispatchEvent(new Event('yehang:stats-ready'))
      } catch {}
    })
    s.addEventListener('error', () => {
      window.__yhStatsLoading = false
    })
    document.head.appendChild(s)
  }, [scriptUrl, siteId, name])

  return null
}
