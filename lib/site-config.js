import fs from 'node:fs'
import path from 'node:path'

/**
 * 站点身份配置（运行时读）。
 *
 * 为什么不在构建期 import：改站名、页脚、导航、主题色这类事不该触发一次
 * 重新构建。这里每次进程第一次用到时读一遍，dev 下按文件 mtime 失效；
 * 读不到或 JSON 坏了就用默认值，站点照常启动，控制台留一条 warn。
 *
 * 文件位置：仓库根的 site.config.json，可用 YEHANG_CONFIG 指向另一份。
 * standalone 部署时这个文件要跟 server.js 放在同一层（next.config 的
 * outputFileTracingIncludes 会带过去）。
 */

const LANGS = ['zh', 'en', 'ja', 'ko']

const DEFAULTS = {
  site: {
    url: 'http://localhost:3000',
    name: { zh: '夜航', en: 'Night Flight', ja: '夜間飛行', ko: '야간 비행' },
    description: { zh: '夜里写点东西的地方。', en: 'A place for things written at night.', ja: '夜に書いたものを置く場所。', ko: '밤에 쓴 것을 두는 곳.' },
    locale: 'zh-CN',
    icon: '/icon.png',
    ogImage: '/og/site.png',
    since: 2026,
  },
  author: { name: '写字的人', avatar: '', email: '', intro: { zh: '在这里写字。', en: 'Writing here.', ja: 'ここで書いています。', ko: '여기서 씁니다.' } },
  home: {
    hero: {
      lead: '这里只放写下来的东西',
      lines: { zh: ['夜里写下的，', '都留在这里。'], en: ['Written at night,', 'kept here.'], ja: ['夜に書いたものを、', 'ここに置く。'], ko: ['밤에 쓴 것을,', '여기에 둔다.'] },
    },
    recent: 3,
    earlier: 6,
  },
  footer: { note: '{site}是站的名字；写字的人是 {author}。', tagline: '', icp: '' },
  nav: ['posts', 'says', 'links', 'memo', 'about', 'log'],
  features: { says: true, memo: true, links: true, log: true, stats: false, aiTranslate: false, bookQuotes: true },
  admin: { path: '/' },
  links: {
    desc: '夜里的写作存档。',
    rules: ['先把本站加进你的友链，再来申请。', '只换写字的站：有自己写的东西、能打开、不挂满广告。'],
  },
  integrations: {
    mixspace: { apiUrl: 'http://127.0.0.1:2333/api/v3' },
    umami: { scriptUrl: '', siteId: '' },
  },
  theme: { accent: '#a8475a' },
}

const NAV_DEFS = {
  posts: { href: '/posts', label: '文稿' },
  says: { href: '/says', label: '一言' },
  links: { href: '/links', label: '友链' },
  memo: { href: '/memo', label: '留言' },
  about: { href: '/about', label: '关于' },
  log: { href: '/log', label: '迭代' },
}

let cache = null
let cacheMtime = 0

function configPath() {
  return process.env.YEHANG_CONFIG || path.join(process.cwd(), 'site.config.json')
}

function merge(base, over) {
  if (Array.isArray(base)) return Array.isArray(over) ? over : base
  if (!base || typeof base !== 'object') return over === undefined ? base : over
  const out = { ...base }
  if (!over || typeof over !== 'object') return out
  for (const [k, v] of Object.entries(over)) out[k] = merge(base[k], v)
  return out
}

function readConfig() {
  const file = configPath()
  try {
    const st = fs.statSync(file)
    if (cache && st.mtimeMs === cacheMtime) return cache
    const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
    const parsed = JSON.parse(raw)
    cache = merge(DEFAULTS, parsed)
    cacheMtime = st.mtimeMs
    return cache
  } catch (error) {
    if (cache) return cache
    if (error?.code !== 'ENOENT') {
      console.warn(`[site-config] 读不了 ${file}，先用默认值：${error.message}`)
    }
    cache = DEFAULTS
    return cache
  }
}

export function getSiteConfig() {
  return readConfig()
}

/** 值可以是字符串，也可以是 { zh, en, ja, ko }；缺语言回落到中文。 */
export function pickLang(value, lang = 'zh') {
  if (value == null) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'object') return value[lang] ?? value.zh ?? Object.values(value)[0] ?? ''
  return String(value)
}

export function siteName(lang = 'zh') {
  return pickLang(getSiteConfig().site.name, lang)
}

export function siteDescription(lang = 'zh') {
  return pickLang(getSiteConfig().site.description, lang)
}

export function siteUrl() {
  return (process.env.SITE_URL || getSiteConfig().site.url || '').replace(/\/+$/, '')
}

export function fillTokens(text, vars = {}) {
  const cfg = getSiteConfig()
  const values = {
    site: pickLang(cfg.site.name, 'zh'),
    author: cfg.author?.name || '',
    year: new Date().getFullYear(),
    ...vars,
  }
  return String(text || '').replace(/\{(site|author|year|url)\}/g, (_, key) =>
    key === 'url' ? siteUrl() : String(values[key] ?? '')
  )
}

/** 某一语言下的页脚句子（占位符已经填好）。 */
export function footerText(kind, lang = 'zh') {
  const cfg = getSiteConfig()
  const raw = pickLang(cfg.footer?.[kind], lang)
  const author = cfg.author?.name || ''
  return fillTokens(raw, { author, site: siteName(lang) })
}

export function isOn(feature) {
  const features = getSiteConfig().features || {}
  return features[feature] !== false
}

/** 导航：[{ key, href, label }]，按配置顺序，并按功能开关过滤。 */
export function navItems() {
  const cfg = getSiteConfig()
  const order = Array.isArray(cfg.nav) && cfg.nav.length ? cfg.nav : DEFAULTS.nav
  const items = []
  for (const key of order) {
    const def = NAV_DEFS[key]
    if (!def) continue
    if (key !== 'posts' && key !== 'about' && !isOn(key)) continue
    items.push({ key, ...def })
  }
  return items
}

/** 页脚导航：比页头多「全部文稿 / 迭代 / RSS」。 */
export function footerItems() {
  const items = navItems().map((item) => {
    if (item.key === 'posts') return { key: 'posts', href: '/posts', label: '全部文稿' }
    if (item.key === 'about') return { key: 'about', href: '/about', label: '关于这个人' }
    return item
  })
  return items
}

export function langCodes() {
  return LANGS
}
