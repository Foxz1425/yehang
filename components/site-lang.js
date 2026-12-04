'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { LANGS, RULES, TEXT } from '../lib/lang-dict'
import { LANG_STORE, readLang } from '../lib/lang-pref'

/**
 * 全站语言层（v42）。
 *
 * 页面是服务端渲染的中文，这里在浏览器里把看得见的字换掉：
 *  - TEXT 里有的整句直接换；带数字/日期的走 RULES；
 *  - placeholder / aria-label / title / alt 一起换；
 *  - 文章页再切 data-lang-body 的正文（标题靠服务端塞的 data-t-xx）；
 *  - 切回中文时把动过的字全部还原。
 *
 * 为什么不到处塞 t()：这个站以服务端组件为主，语言又只是浏览器里的偏好，
 * 一张表 + 一次替换比给二十个文件加参数干净；换语言不用刷新，也不用重新取数。
 */

const ATTRS = ['placeholder', 'aria-label', 'title', 'alt']

// 站名由 layout 从 site.config.json 传进来；这个模块在浏览器里跑，读不到配置文件。
let siteNames = { zh: '夜航', en: 'Night Flight', ja: '夜間飛行', ko: '야간 비행' }

let touchedText = [] // { node } 或 { el }
let touchedAttrs = [] // { el, attr, value }

function pick(entry, lang) {
  if (!entry) return null
  const v = entry[lang]
  return typeof v === 'string' ? v : null
}

function translate(raw, lang) {
  if (typeof raw !== 'string') return null
  const lead = raw.match(/^\s*/)[0]
  const tail = raw.match(/\s*$/)[0]
  const core = raw.trim()
  if (!core) return null

  const exact = pick(TEXT[core], lang)
  if (exact != null) return lead + exact + tail

  for (const rule of RULES) {
    const m = core.match(rule.re)
    const make = m && rule[lang]
    if (make) return lead + make(m) + tail
  }
  return null
}

function restoreAll() {
  for (const item of touchedText) {
    if (item.el) item.el.textContent = item.value
    else if (item.node) item.node.nodeValue = item.value
  }
  for (const { el, attr, value } of touchedAttrs) el.setAttribute(attr, value)
  touchedText = []
  touchedAttrs = []
}

function applyArticle(lang) {
  const bodies = [...document.querySelectorAll('[data-lang-body]')].filter(
    (el) => !el.closest('[data-i18n-group]')
  )
  if (!bodies.length) return
  const deck = document.getElementById('post-deck')
  const hasLang = lang !== 'zh' && bodies.some((el) => el.getAttribute('data-lang-body') === lang)
  const target = hasLang ? lang : 'zh'
  for (const el of bodies) el.hidden = el.getAttribute('data-lang-body') !== target
  if (deck) deck.hidden = target !== 'zh'
  // 摘要块：这一语言有摘要就换过去（v96）；没有就收起来，别留一段中文在那儿
  const note = document.getElementById('ai-note')
  if (note) {
    const blocks = [...note.querySelectorAll('[data-ai-summary]')]
    if (blocks.length) {
      const hit = blocks.find((el) => el.getAttribute('data-ai-summary') === target) || null
      for (const el of blocks) el.hidden = el !== hit
      note.hidden = !hit && !note.querySelector('.ai-note__more')
    }
  }
}

/** 留言这类「别人写的内容」：每组自己判断有没有译文，没有就留中文（v50） */
function applyGroups(lang) {
  for (const group of document.querySelectorAll('[data-i18n-group]')) {
    const kids = group.querySelectorAll('[data-lang-body]')
    if (!kids.length) continue
    const hasLang =
      lang !== 'zh' && [...kids].some((el) => el.getAttribute('data-lang-body') === lang)
    const target = hasLang ? lang : 'zh'
    for (const el of kids) el.hidden = el.getAttribute('data-lang-body') !== target
  }
}

/** 外部的随机句子没有译文：外语视图里收起来，别留一条中文在那儿 */
function applyForeign(lang) {
  for (const el of document.querySelectorAll('[data-foreign]')) {
    el.hidden = lang !== 'zh'
  }
}

/** 标签页标题：站名换写法，页面名（文稿 / 关于我…）词典里有的也一起换；文章页的题目也换（v97） */
function applyTitle(lang) {
  if (!document.title) return
  const h1 = document.querySelector('h1.post__title')
  const zhTitle = h1 ? h1.getAttribute('data-t-zh') : ''
  let t = document.title
  for (const code of ['en', 'ja', 'ko']) t = t.split(siteNames[code]).join(siteNames.zh)
  let next = t
  if (lang !== 'zh') {
    if (h1 && zhTitle) {
      // 文章页：h1 上有服务端塞的 data-t-zh / data-t-ja…，题目跟着译文走
      const translated = h1.getAttribute(`data-t-${lang}`) || zhTitle
      next = `${translated} · ${siteNames[lang]}`
    } else {
      const zhName = siteNames.zh
      const parts = t.split(' · ')
      if (parts[parts.length - 1] === zhName) {
        const page = parts.slice(0, -1).join(' · ')
        const pageOut = page ? TEXT[page]?.[lang] || page : ''
        next = pageOut ? `${pageOut} · ${siteNames[lang]}` : siteNames[lang]
      } else {
        next = t.split(zhName).join(siteNames[lang])
      }
    }
  } else if (h1 && zhTitle) {
    next = `${zhTitle} · ${siteNames.zh}`
  }
  if (next !== document.title) document.title = next
}

function apply(lang) {
  restoreAll()
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang
  applyArticle(lang)
  applyGroups(lang)
  applyForeign(lang)
  if (lang !== 'zh') {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null)
    const nodes = []
    while (walker.nextNode()) nodes.push(walker.currentNode)

    for (const node of nodes) {
      // 轮播那块自己认语言（首页题记），别在这里重复换字
      if (node.parentElement && node.parentElement.closest('[data-no-lang]')) continue
      const next = translate(node.nodeValue, lang)
      if (next == null) continue
      touchedText.push({ node, value: node.nodeValue })
      node.nodeValue = next
    }

    for (const attr of ATTRS) {
      for (const el of document.querySelectorAll(`[${attr}]`)) {
        // 自己认语言的块（页脚喜欢、首页题记这种）连属性也交给它自己
        if (el.closest('[data-no-lang]')) continue
        const next = translate(el.getAttribute(attr), lang)
        if (next == null) continue
        touchedAttrs.push({ el, attr, value: el.getAttribute(attr) })
        el.setAttribute(attr, next)
      }
    }

    // 服务端塞好的译文标题（文章的、列表里的）
    for (const el of document.querySelectorAll(`[data-t-${lang}]`)) {
      touchedText.push({ el, value: el.textContent })
      el.textContent = el.getAttribute(`data-t-${lang}`)
    }
  }
  applyTitle(lang)
  // 正文换了，右侧阅读进度要重新量；状态板要重新收一次标题
  window.dispatchEvent(new Event('resize'))
  window.dispatchEvent(new Event('yehang:lang-applied'))
}
export function SiteLang({ names = {} }) {
  const pathname = usePathname()

  useEffect(() => {
    siteNames = { ...siteNames, ...names }
    const run = () => apply(readLang())
    run()
    window.addEventListener('yehang:lang', run)
    window.addEventListener('yehang:lang-reapply', run)

    // Next 在 hydration 和客户端跳转时会把 <title> 重新写回中文，站名跟着变回去。
    // 盯住 head，一有改动就按当前语言再写一次（写之前比较，值一样就不动，不会死循环）。
    let raf = 0
    const mo = new MutationObserver(() => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        applyTitle(readLang())
      })
    })
    mo.observe(document.head, { childList: true, subtree: true, characterData: true })

    return () => {
      window.removeEventListener('yehang:lang', run)
      window.removeEventListener('yehang:lang-reapply', run)
      mo.disconnect()
      if (raf) cancelAnimationFrame(raf)
    }
  }, [pathname])

  return null
}

export function LangDots() {
  const [lang, setLang] = useState('zh')

  useEffect(() => {
    setLang(readLang())
  }, [])

  function choose(code) {
    try {
      localStorage.setItem(LANG_STORE, code)
    } catch {}
    setLang(code)
    window.dispatchEvent(new Event('yehang:lang'))
  }

  return (
    <div className="lang-dots" role="group" aria-label="语言">
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          className={`langs__item${lang === l.code ? ' is-on' : ''}`}
          aria-current={lang === l.code ? 'true' : undefined}
          onClick={() => choose(l.code)}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}
