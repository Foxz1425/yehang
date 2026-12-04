// 语言偏好（v71）：选过的记住，没选过的跟对方的系统语言走。
// 只在浏览器里用；服务端照旧渲染中文，切字还是靠 site-lang 那一层。

export const LANG_STORE = 'yehang:lang'

const KNOWN = ['en', 'zh', 'ja', 'ko']

/** 按 navigator.languages 的顺序找第一种站上有的语言；一套都没有就返回 null（不猜） */
export function detectLang() {
  if (typeof navigator === 'undefined') return null
  const list =
    Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages
      : navigator.language
        ? [navigator.language]
        : []
  for (const raw of list) {
    const code = String(raw || '').toLowerCase()
    for (const known of KNOWN) {
      if (code === known || code.startsWith(`${known}-`)) return known
    }
  }
  return null
}

/** 这台机器上选过的优先；没选过就跟系统；系统不是这四种就用中文 */
export function readLang() {
  try {
    const saved = localStorage.getItem(LANG_STORE)
    if (saved && KNOWN.includes(saved)) return saved
  } catch {}
  return detectLang() || 'zh'
}
