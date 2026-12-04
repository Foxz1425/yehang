const escapeHtml = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

function headingId(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[`*_~]/g, '')
    .replace(/\s+/g, '-')
}

/** 从 Markdown 里抽出二三级标题，供侧边目录使用（跳过代码块内内容）。 */
export function extractHeadings(md) {
  const lines = String(md || '').replace(/\r\n/g, '\n').split('\n')
  const out = []
  let inFence = false
  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const m = line.match(/^(#{2,3})\s+(.+)$/)
    if (!m) continue
    const text = m[2].replace(/[*_`]/g, '').trim()
    out.push({ id: headingId(m[2]), text, level: m[1].length })
  }
  return out
}

function inline(text) {
  let out = escapeHtml(text)
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>')
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1" loading="lazy">')
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" rel="noopener">$1</a>')
  return out
}

/**
 * 极简 Markdown → HTML。覆盖本站用到的语法：
 * 标题、段落、围栏代码、引用、有序/无序列表、分隔线、行内代码/粗斜体/链接/图片。
 */
export function markdownToHtml(md) {
  const lines = String(md || '').replace(/\r\n/g, '\n').split('\n')
  const html = []
  let i = 0
  let para = []
  let list = null

  const flushPara = () => {
    if (para.length) {
      html.push(`<p>${inline(para.join(' '))}</p>`)
      para = []
    }
  }
  const flushList = () => {
    if (list) {
      html.push(`<${list.tag}>${list.items.map((t) => `<li>${inline(t)}</li>`).join('')}</${list.tag}>`)
      list = null
    }
  }

  while (i < lines.length) {
    const line = lines[i]

    const fence = line.match(/^```(\w*)\s*$/)
    if (fence) {
      flushPara()
      flushList()
      const lang = fence[1] || 'text'
      const code = []
      i++
      while (i < lines.length && !/^```/.test(lines[i])) {
        code.push(lines[i])
        i++
      }
      i++
      html.push(
        `<figure class="code-block"><figcaption><span>${escapeHtml(lang)}</span></figcaption>` +
          `<pre><code class="language-${escapeHtml(lang)}">${escapeHtml(code.join('\n'))}</code></pre></figure>`
      )
      continue
    }

    if (/^#{2,4}\s+/.test(line)) {
      flushPara()
      flushList()
      const level = line.match(/^#+/)[0].length
      const text = line.replace(/^#+\s+/, '')
      html.push(`<h${level} id="${headingId(text)}">${inline(text)}</h${level}>`)
      i++
      continue
    }

    if (/^\s*>\s?/.test(line)) {
      flushPara()
      flushList()
      const quote = []
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s*>\s?/, ''))
        i++
      }
      html.push(`<blockquote><p>${inline(quote.join(' '))}</p></blockquote>`)
      continue
    }

    if (/^\s*[-*+]\s+/.test(line)) {
      flushPara()
      if (!list || list.tag !== 'ul') {
        flushList()
        list = { tag: 'ul', items: [] }
      }
      list.items.push(line.replace(/^\s*[-*+]\s+/, ''))
      i++
      continue
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      flushPara()
      if (!list || list.tag !== 'ol') {
        flushList()
        list = { tag: 'ol', items: [] }
      }
      list.items.push(line.replace(/^\s*\d+\.\s+/, ''))
      i++
      continue
    }

    if (/^\s*(---|\*\*\*|___)\s*$/.test(line)) {
      flushPara()
      flushList()
      html.push('<hr>') // taste-skill-ignore: 正文里的分隔线是 Markdown 语义，不是装饰
      i++
      continue
    }

    if (!line.trim()) {
      flushPara()
      flushList()
      i++
      continue
    }

    para.push(line.trim())
    i++
  }

  flushPara()
  flushList()
  return html.join('\n')
}

export function plainSummary(text, limit = 90) {
  const lines = String(text || '')
    .replace(/```[\s\S]*?```/g, '')
    .split('\n')

  let para = ''
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    if (/^#{1,6}\s/.test(line)) continue
    if (/^(---|\*\*\*|___)$/.test(line)) continue
    if (/^[-*+]\s|^\d+\.\s/.test(line)) continue
    if (/^>/.test(line)) continue
    para = line
    break
  }

  const clean = para
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  return clean.length > limit ? clean.slice(0, limit) + '…' : clean
}

/**
 * 取一篇文章的最后一句，给首页引语用。
 * 优先最后一段的末句；太短就往前并一句。标题、列表、引用、代码一律跳过。
 */
export function closingLine(text, limit = 60) {
  const paras = String(text || '')
    .replace(/```[\s\S]*?```/g, '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .filter(
      (s) =>
        !/^#{1,6}\s/.test(s) &&
        !/^(---|\*\*\*|___)$/.test(s) &&
        !/^[-*+]\s|^\d+\.\s|^>/.test(s)
    )

  const last = paras[paras.length - 1]
  if (!last) return ''

  const clean = last
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  const parts = clean.split(/(?<=[。！？])/).filter(Boolean)
  let line = parts[parts.length - 1] || clean
  if (line.length < 4 && parts.length > 1) line = parts[parts.length - 2] + line

  return line.length > limit ? line.slice(0, limit) + '…' : line
}

/**
 * 把正文开头的第一段抽出来当导语，剩下的再交给正文。
 * 单篇的首屏因此有一句 21px 的引导句，正文里不会重复同一句。
 */
export function takeLead(text, limit = 120) {
  const source = String(text || '').replace(/\r\n/g, '\n')
  const lines = source.split('\n')

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim()
    if (!line) continue
    if (/^#{1,6}\s/.test(line)) continue
    if (/^(```|~~~)/.test(line)) break
    if (/^(---|\*\*\*|___)$/.test(line)) continue
    if (/^[-*+]\s|^\d+\.\s/.test(line)) continue
    if (/^>/.test(line)) continue

    const clean = line
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/[*_`>#]/g, '')
      .replace(/\s+/g, ' ')
      .trim()

    if (!clean) continue

    const rest = lines.slice()
    rest.splice(i, 1)
    return {
      lead: clean.length > limit ? clean.slice(0, limit) + '…' : clean,
      rest: rest.join('\n'),
    }
  }

  return { lead: '', rest: source }
}

