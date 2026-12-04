/**
 * 列表摘句：首页 / 文稿页 / RSS 用的那一句，不等同于文章页导语。
 *
 * 来源顺序：
 *   1. 后台「博文 → 摘要」里作者自己写的那一句（必须是正文里真实出现过的话）；
 *   2. 没有，或那句不在正文里，就按原来的办法从正文第一段取。
 *
 * 为什么不用 post.summary 直接当文章导语：文章页的导语和正文开头是另一件事。
 * 这里只负责「列表上露哪一句」，文章页仍然从正文开头取导语（见 app/posts/[category]/[slug]/page.js）。
 */

const STRIP_MARKDOWN = [
  [/!\[[^\]]*\]\([^)]*\)/g, ''],
  [/\[([^\]]+)\]\([^)]*\)/g, '$1'],
  [/[*_`>#]/g, ''],
]

function cleanLine(raw) {
  let out = String(raw || '').replace(/\r\n/g, '\n').trim()
  for (const [re, to] of STRIP_MARKDOWN) out = out.replace(re, to)
  return out.replace(/\s+/g, ' ').trim()
}

/** 比较用：去掉空白和标点，只留字，避免「立秋。」和「立秋」被当成两句。 */
function comparable(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[\s\u3000]/g, '')
    .replace(/[。！？!?，,、；;：:…—\-·「」『』“”‘’"'（）()《》〈〉【】\[\]]/g, '')
}

function clamp(text, limit) {
  const clean = cleanLine(text)
  if (!clean) return ''
  if (!limit || clean.length <= limit) return clean
  return clean.slice(0, limit).replace(/[\s，,、；;：:]+$/, '') + '…'
}

function paragraphs(text) {
  const lines = String(text || '').replace(/```[\s\S]*?```/g, '').replace(/\r\n/g, '\n').split('\n')
  const out = []
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    if (/^#{1,6}\s/.test(line)) continue
    if (/^(---|\*\*\*|___)$/.test(line)) continue
    if (/^[-*+]\s|^\d+\.\s|^>/.test(line)) continue
    const clean = cleanLine(line)
    if (clean) out.push(clean)
  }
  return out
}

/**
 * 从某一语种的正文里取列表导语（用在译文上）：
 * 和中文一样跳过「标题回声」的第一段，然后取这段里的第一句。
 * 这不是把中文摘句按序号硬配过去——只是把同一套提取规则用在译文本身上。
 */
export function textLead(text, title = '', limit = 80) {
  const paras = paragraphs(text)
  const titleKey = comparable(title)

  for (const para of paras) {
    const key = comparable(para)
    if (titleKey && (key === titleKey || (key.length <= titleKey.length + 1 && key.startsWith(titleKey)))) continue
    const first = (para.match(new RegExp(`^.{1,${limit}}?[。！？!?]`)) || [para])[0]
    return clamp(first, limit)
  }

  return ''
}

/**
 * 取列表摘句。
 * - 作者在后台「摘要」里写的话，只有能在本篇正文里原样找到时才采用；
 *   找不到就当没写（不拿别处的句子、不拿 AI 简介顶上）。
 * - 自动提取时跳过「和标题重了的那一句」（《立秋》的第一段就是「立秋。」），
 *   取同篇下一段；标题回声不是导语。
 */
export function listExcerpt(post, limit = 80) {
  const text = String(post?.text || '')
  const title = cleanLine(post?.title || '')
  const chosen = cleanLine(post?.summary || '')

  if (chosen && comparable(chosen)) {
    const haystack = comparable(text)
    if (haystack && haystack.includes(comparable(chosen))) return clamp(chosen, limit)
  }

  const paras = paragraphs(text)
  if (!paras.length) return ''

  const titleKey = comparable(title)
  let first = paras[0]
  for (const para of paras) {
    const key = comparable(para)
    if (!key) continue
    // 只有一句「标题。」这种回声才跳过；正文里正常的长段不因为开头像标题就丢。
    if (titleKey && (key === titleKey || (key.length <= titleKey.length + 1 && key.startsWith(titleKey)))) continue
    first = para
    break
  }

  return clamp(first, limit)
}
