// 原创摘句的抽取与指纹（510）
//
// 一言「稿子里捡的几句」和首页题记都从正文里捡句子，两边必须用同一套规则：
// 以前这段逻辑只写在 app/says/page.js 里，后台同步任务看不到，只能人工补译文。
// 现在抽成纯函数：页面在渲染时抽、后台任务在收字/对齐时也抽，规则只有一份。
//
// 规则（v31 起没变过）：
//   - 只从「正文段落」里摘：标题、列表、引用、表格、含行内代码的句子一律跳过；
//   - 句子必须带收尾标点，去掉标点后 4–42 字；
//   - 引号拆开的半句不要（左右引号数量对不上）；
//   - 每篇最多捡最后两句。
//
// 注意：这里返回的是「按正文顺序的全部候选」，调用方自己 slice(-2)；
// 不要在这个函数里按篇去重——去重会改变「最后两句」是哪两句。

import { createHash } from 'node:crypto'

export const QUOTE_LANGS = ['ja', 'ko', 'en']

/** 空白折叠成单个空格（比对译文片段、做指纹前都先过这一道） */
export function normalizeSpace(value) {
  return String(value == null ? '' : value)
    .replace(/\s+/g, ' ')
    .trim()
}

export function sha256Hex(value) {
  return createHash('sha256').update(String(value == null ? '' : value)).digest('hex')
}

/** 一条中文摘句的稳定指纹（16 位够用；用来做 (post_id, zh_hash, lang) 的唯一键） */
export function quoteFingerprint(zh) {
  return sha256Hex(normalizeSpace(zh)).slice(0, 16)
}

/**
 * 一篇正文 → 全部候选句（按正文顺序，可能有重复）。
 * 末尾的 `.slice(-2)` 是「收尾两句」的规则，由调用方执行。
 */
export function extractQuoteLines(text) {
  const blocks = String(text == null ? '' : text)
    .replace(/```[\s\S]*?```/g, ' ')
    .split(/\n+/)

  const out = []
  for (const block of blocks) {
    const t = block.trim()
    if (!t) continue
    if (/^(#{1,6}\s|[-*+]\s|\d+[.)]\s|>|\||<)/.test(t)) continue
    if (t.includes('`')) continue

    const sentences = t.match(/[^。！？!?]+[。！？!?]?/g) || []
    for (const s of sentences) {
      const line = s.replace(/\s+/g, ' ').trim()
      if (!line) continue
      if (!/[。！？!?]$/.test(line)) continue
      if (/^[”’」』）)]/.test(line)) continue
      // 引号拆开的半句不要
      const opens = (line.match(/[“「『]/g) || []).length
      const closes = (line.match(/[”」』]/g) || []).length
      if (opens !== closes) continue

      const bare = line.replace(/[。！？!?]+$/, '').trim()
      if (bare.length < 4 || bare.length > 42) continue
      out.push(line)
    }
  }
  return out
}

/** 收尾两句（一言附注、首页题记、后台摘句同步都用这一份） */
export function tailQuotes(text, perPost = 2) {
  const all = extractQuoteLines(text)
  return all.slice(-perPost)
}
