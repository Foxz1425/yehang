'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { currentTheme, readStoredTheme, toggleTheme, watchSystemTheme } from '../lib/theme'

function Sun() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6" />
    </svg>
  )
}

function Moon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
      <path d="M20 14.4A8.4 8.4 0 0 1 9.6 4a8.5 8.5 0 1 0 10.4 10.4Z" />
    </svg>
  )
}

export default function SiteHeader({ title = '夜航', names = {}, items = [] }) {
  const pathname = usePathname() || '/'
  const router = useRouter()
  const [theme, setTheme] = useState('light')
  const [follow, setFollow] = useState(true)

  // 不在页面加载时预取：小机器上，每页 7–10 个 RSC 预取等于多渲染好几遍。
  // 鼠标移上来 / 键盘聚焦时再预取，桌面端该快还是快；手机上省掉这些往返。
  const prefetch = (href) => {
    try {
      router.prefetch(href)
    } catch {}
  }

  useEffect(() => {
    // 系统配色变了就跟着换（只有用户没手动选过的时候）；手动切换也会派发 themechange
    const sync = () => {
      setTheme(currentTheme())
      setFollow(!readStoredTheme())
    }
    sync()
    const stop = watchSystemTheme()
    document.addEventListener('themechange', sync)
    return () => {
      stop()
      document.removeEventListener('themechange', sync)
    }
  }, [])

  const label = `${theme === 'dark' ? '切到浅色' : '切到深色'}${follow ? '（跟随系统）' : ''}`

  return (
    <header className="bar">
      <div className="shell bar__inner">
        <Link
          className="brand"
          href="/"
          prefetch={false}
          onMouseEnter={() => prefetch('/')}
          onFocus={() => prefetch('/')}
          aria-label={`${title} · 首页`}
        >
          {/* 用 64px 的 icon.png，不拉后台那张 960px 的原图：30px 一个头像不值 70KB */}
          <img className="brand__mark" src="/icon.png" alt="" width="30" height="30" />
          <span className="brand__name" data-t-en={names.en} data-t-ja={names.ja} data-t-ko={names.ko}>
            {title}
          </span>
        </Link>

        <nav className="nav" aria-label="主导航">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              onMouseEnter={() => prefetch(item.href)}
              onFocus={() => prefetch(item.href)}
              data-active={pathname.startsWith(item.href) ? 'true' : 'false'}
            >
              {item.label}
            </Link>
          ))}
          <a href="/feed.xml">RSS</a>
          <button
            type="button"
            className="toggle"
            onClick={() => toggleTheme()}
            aria-label={label}
            title={label}
            aria-pressed={theme === 'dark'}
          >
            {/* 两个图标都在，谁显谁隐由 CSS 看 data-theme 决定：免得首帧闪一下太阳 */}
            <span className="toggle__sun">
              <Sun />
            </span>
            <span className="toggle__moon">
              <Moon />
            </span>
          </button>
        </nav>
      </div>
    </header>
  )
}
