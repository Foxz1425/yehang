'use client'

// 主题：默认跟着系统走；手动切过之后记在 localStorage，系统再变也不动它。
// 切换时用水波盖过整页：一道浪从下往上把新的纸色推上去，浪尖上带一条梅色。

const KEY = 'theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'

// 与 globals.css 里的 --paper 同步；浪的颜色要提前知道目标色，所以在这里写死两份
const PAPER = { light: '#f1f0ec', dark: '#16140f' }

let waveEl = null
let waveAnim = null
let swapTimer = 0

export function readStoredTheme() {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' ? v : null
  } catch {
    return null
  }
}

export function currentTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
}

export function systemTheme() {
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

function syncMeta(theme) {
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', PAPER[theme])
}

export function applyTheme(theme, { persist = false } = {}) {
  document.documentElement.setAttribute('data-theme', theme)
  document.documentElement.style.colorScheme = theme
  syncMeta(theme)
  if (persist) {
    try {
      localStorage.setItem(KEY, theme)
    } catch {}
  }
  document.dispatchEvent(new Event('themechange'))
}

function clearWave() {
  if (swapTimer) {
    clearTimeout(swapTimer)
    swapTimer = 0
  }
  if (waveAnim) {
    try {
      waveAnim.cancel()
    } catch {}
    waveAnim = null
  }
  if (waveEl) {
    waveEl.remove()
    waveEl = null
  }
}

/**
 * 斜向擦除：一片玻璃从右上角斜着压下来，往左下扫完整屏。
 * 玻璃是一个 225° 的渐变遮罩（黑 = 盖住、透明 = 露出），用 @property 把遮罩的停点
 * 当数字来补间；停点走到哪，磨砂的边就跟到哪。换色在「几乎盖满」那一刻发生。
 */
function playWave(next, onSwap) {
  clearWave()
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    onSwap()
    return
  }

  const el = document.createElement('div')
  el.className = 'theme-wave'
  el.setAttribute('aria-hidden', 'true')
  el.style.setProperty('--wave-fill', PAPER[next])
  document.body.appendChild(el)
  waveEl = el

  const duration = 1300
  // 遮罩停点由 CSS animation 驱动（见 globals.css 的 @keyframes wave-wipe）：
  // 72% 时已经盖满，74% 换色（这时玻璃还是实心的），之后玻璃淡出露出新主题。
  swapTimer = window.setTimeout(() => {
    onSwap()
    swapTimer = 0
  }, Math.round(duration * 0.74))

  const finish = () => {
    if (document.documentElement.getAttribute('data-theme') !== next) onSwap()
    clearWave()
  }
  el.addEventListener('animationend', finish, { once: true })
  // 兜底：动画事件没来（比如标签页切走）也要收干净
  waveAnim = { cancel: () => el.removeEventListener('animationend', finish), duration }
  window.setTimeout(() => {
    if (waveEl === el) finish()
  }, duration + 260)
}

export function switchTheme(next, { persist = false } = {}) {
  if (next === currentTheme() && !persist) return
  playWave(next, () => applyTheme(next, { persist }))
}

export function toggleTheme() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark'
  switchTheme(next, { persist: true })
}

/** 系统主题变了：只要用户没手动选过，就跟着换 */
export function watchSystemTheme() {
  const mq = window.matchMedia(DARK_QUERY)
  const onChange = () => {
    if (readStoredTheme()) return
    switchTheme(mq.matches ? 'dark' : 'light')
  }
  if (mq.addEventListener) {
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }
  mq.addListener(onChange)
  return () => mq.removeListener(onChange)
}
