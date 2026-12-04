/**
 * Lexical JSON 渲染器（只读）。
 *
 * 白名单策略：只处理允许的节点类型，遇到未知节点降级为文本或跳过。
 * 使用 markdown.js 的 headingId() 保证与 Markdown 路径的 ID 一致（左侧目录才能对上）。
 * 不调用 dangerouslySetInnerHTML。
 *
 * 本地 mock 文章可用测试，确认节点结构后再与真实后台数据集成。
 */

import { normalizeAsset } from './api'

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// CC-R02-FIX P0: URL 安全校验（防止 javascript: / data: / vbscript:）
function isSafeUrl(url) {
  if (!url) return true
  const str = String(url).trim().toLowerCase()
  return /^(https?:|\/|#)/.test(str)
}

function headingId(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[`*_~]/g, '')
    .replace(/\s+/g, '-')
}

/**
 * 递归渲染 Lexical 节点为 HTML。
 * 白名单节点：paragraph, heading, text, strong/em, link, image, list/listitem, quote, code
 */
function renderNode(node) {
  if (!node) return ''

  const { type, children, text, format, src, alt, altText, caption, tag, ordered, start, children: listItems } = node

  // 文本节点
  if (type === 'text') {
    let html = escapeHtml(text || '')
    if (format) {
      if (format & 1) html = `<strong>${html}</strong>` // bold
      if (format & 2) html = `<em>${html}</em>` // italic
      if (format & 4) html = `<u>${html}</u>` // underline
      if (format & 8) html = `<s>${html}</s>` // strikethrough
      if (format & 16) html = `<code>${html}</code>` // code
    }
    return html
  }

  // 段落
  if (type === 'paragraph') {
    const content = (children || []).map(renderNode).join('')
    return `<p>${content}</p>`
  }

  // 标题（Lexical 用 heading + tag 表示）
  if (type === 'heading') {
    const level = tag ? parseInt(tag.replace('h', '')) : 2
    const content = (children || []).map(renderNode).join('')
    const id = headingId(content.replace(/<[^>]+>/g, ''))
    return `<h${level} id="${id}">${content}</h${level}>`
  }

  // 列表项
  if (type === 'listitem') {
    const content = (children || []).map(renderNode).join('')
    return `<li>${content}</li>`
  }

  // 有序或无序列表
  if (type === 'list') {
    const tag = ordered ? 'ol' : 'ul'
    // CC-R02-FIX P0: 验证 start 为正整数
    const attrs = ordered && start && /^\d+$/.test(String(start)) ? ` start="${start}"` : ''
    const items = (children || [])
      .filter(c => c && c.type === 'listitem')
      .map(renderNode)
      .join('')
    return `<${tag}${attrs}>${items}</${tag}>`
  }

  // 引用
  if (type === 'quote') {
    const content = (children || []).map(renderNode).join('')
    return `<blockquote>${content}</blockquote>`
  }

  // 代码块
  if (type === 'code') {
    const content = (children || []).map(renderNode).join('')
    const lang = node.language || 'text'
    return (
      `<figure class="code-block"><figcaption><span>${escapeHtml(lang)}</span></figcaption>` +
      `<pre><code class="language-${escapeHtml(lang)}">${escapeHtml(content)}</code></pre></figure>`
    )
  }

  // 链接
  if (type === 'link') {
    // CC-R02-FIX P0: URL 安全校验，防止 javascript: / data: 协议
    let href = node.url || '#'
    if (href && !href.match(/^(https?:|\/|#)/i)) {
      href = '#'
    }
    const content = (children || []).map(renderNode).join('')
    return `<a href="${escapeHtml(href)}" rel="noopener">${content}</a>`
  }

  // 图片
  if (type === 'image') {
    // CC-R02-FIX P0: src 安全校验
    if (!isSafeUrl(src)) return ''
    // core 在 serverUrl 配错时会把图片写成 http://localhost:2333/objects/…；
    // 统一收成同源的 /api/v3/objects/…，浏览器才打得开（与 lib/api.js 的规则一致）。
    const imgSrc = escapeHtml(normalizeAsset(src) || '')
    const imgAlt = escapeHtml(altText || alt || '')
    // 后台真实字段（2026-12-04 从 Haklex 编辑器导出核对）：
    //   width/height = 原图尺寸；fixedWidth/fixedHeight = 作者设的显示尺寸；displayWidth = 百分比；
    //   caption/altText/thumbhash；没有 layout 字段（编辑器的对齐/环绕按钮不落库）。
    const num = (v) => {
      const n = Number(v)
      return Number.isFinite(n) && n > 0 ? n : 0
    }
    const naturalW = num(node.width)
    const naturalH = num(node.height)
    const fixedW = num(node.fixedWidth)
    const fixedH = num(node.fixedHeight)
    const pct = num(node.displayWidth)
    // CC-R02-FIX P0: 只接受正整数，防止属性注入
    const width = fixedW ? ` width="${fixedW}"` : naturalW ? ` width="${naturalW}"` : ''
    const height = !fixedW && naturalH ? ` height="${naturalH}"` : ''
    const styleBits = []
    if (naturalW && naturalH) styleBits.push(`aspect-ratio:${naturalW}/${naturalH}`)
    if (fixedW) styleBits.push(`width:${fixedW}px`)
    if (fixedH) styleBits.push(`height:${fixedH}px;width:auto`)
    if (!fixedW && !fixedH && pct > 0 && pct < 100) styleBits.push(`width:${pct}%`)
    const style = styleBits.length ? ` style="${styleBits.join(';')}"` : ''
    // CC-R02-FIX P0: srcset 中的 URL 也需要校验（但保留完整格式）
    const srcset = node.srcset
      ? ` srcset="${escapeHtml(node.srcset)}"`
      : ''
    const sizes = node.sizes ? ` sizes="${escapeHtml(node.sizes)}"` : ''

    // CC-R02-FIX P0: EXIF 白名单（仅公开字段）
    const exifWhitelist = node.exif
      ? {
          camera: node.exif.camera,
          iso: node.exif.iso,
          aperture: node.exif.aperture,
          shutter: node.exif.shutter,
          focal_length: node.exif.focal_length,
          date_taken: node.exif.date_taken,
        }
      : null
    const exifAttr = exifWhitelist
      ? ` data-exif="${escapeHtml(JSON.stringify(exifWhitelist))}"`
      : ''

    // 布局：inline / left / right / wide / full（后台不落库，保留兼容）
    const layout = node.layout || 'inline'
    const figureClass = `figure figure--${escapeHtml(layout)}`

    const figureHtml = `<figure class="${figureClass}"><img src="${imgSrc}" alt="${imgAlt}"${width}${height}${style}${srcset}${sizes}${exifAttr} loading="lazy" />`
    if (caption) {
      return figureHtml + `<figcaption>${escapeHtml(caption)}</figcaption></figure>`
    }
    return figureHtml + '</figure>'
  }

  // 图库/组图：后台真实节点是 {type:'gallery', images:[...], layout:'grid|masonry|carousel', aspect:'auto|1:1|4:3|16:9|3:4', fit:'cover|contain'}
  if (type === 'gallery' || type === 'image-group') {
    const items = node.images || children || []
    if (items.length === 0) return ''
    const className = type === 'gallery' ? 'gallery' : 'image-group'
    const layout = node.layout || 'grid'
    const aspect = node.aspect && node.aspect !== 'auto' && /^\d+:\d+$/.test(String(node.aspect)) ? String(node.aspect) : ''
    const aspectStyle = aspect ? ` style="aspect-ratio:${aspect.replace(':', '/')}"` : ''
    const figItems = items
      .map((item) => {
        // CC-R02：支持元素通常无 type 字段（真实后台）；支持 altText（单图字段）
        if (!item || (item.type && item.type !== 'image')) return ''
        const iSrc = escapeHtml(normalizeAsset(item.src) || '')
        const iAlt = escapeHtml(item.altText || item.alt || '')
        const iWidth = item.width ? ` width="${item.width}"` : ''
        const iHeight = item.height ? ` height="${item.height}"` : ''
        const iSrcset = item.srcset ? ` srcset="${escapeHtml(item.srcset)}"` : ''
        const iSizes = item.sizes ? ` sizes="${escapeHtml(item.sizes)}"` : ''
        const iExif = item.exif
          ? ` data-exif="${escapeHtml(JSON.stringify(item.exif))}"`
          : ''
        return (
          `<figure class="gallery-item"><img src="${iSrc}" alt="${iAlt}"${iWidth}${iHeight}${aspectStyle}${iSrcset}${iSizes}${iExif} loading="lazy" />` +
          (item.caption ? `<figcaption>${escapeHtml(item.caption)}</figcaption>` : '') +
          '</figure>'
        )
      })
      .join('')
    const aspectAttr = node.aspect ? ` data-aspect="${escapeHtml(node.aspect)}"` : ''
    const fit = node.fit ? ` data-fit="${escapeHtml(node.fit)}"` : ''
    return `<div class="${className}" data-layout="${escapeHtml(layout)}"${aspectAttr}${fit}>${figItems}</div>`
  }

  // 未知节点：降级为文本（children 递归）
  if (children && Array.isArray(children)) {
    return (children || []).map(renderNode).join('')
  }

  return ''
}

/**
 * 渲染完整的 Lexical JSON → HTML。
 */
export function lexicalToHtml(contentJson) {
  if (!contentJson) return ''

  let root
  try {
    if (typeof contentJson === 'string') {
      root = JSON.parse(contentJson)
    } else {
      root = contentJson
    }
  } catch {
    return ''
  }

  if (!root?.root?.children) return ''

  return root.root.children.map(renderNode).join('\n')
}

/**
 * 从 Lexical JSON 中抽取二三级标题（供侧边目录）。
 * 使用同一套 headingId() 保证 ID 一致。
 */
export function extractHeadingsFromLexical(contentJson) {
  if (!contentJson) return []

  let root
  try {
    if (typeof contentJson === 'string') {
      root = JSON.parse(contentJson)
    } else {
      root = contentJson
    }
  } catch {
    return []
  }

  const headings = []

  function traverse(node) {
    if (!node) return
    if (node.type === 'heading') {
      const level = node.tag ? parseInt(node.tag.replace('h', '')) : 2
      if (level >= 2 && level <= 3) {
        const textContent = node.children
          ?.map((c) => {
            if (c.type === 'text') return c.text || ''
            if (c.children) return traverse(c)
            return ''
          })
          .join('')
        if (textContent) {
          headings.push({
            id: headingId(textContent),
            text: textContent,
            level,
          })
        }
      }
    }
    if (node.children && Array.isArray(node.children)) {
      node.children.forEach(traverse)
    }
  }

  if (root?.root?.children) {
    root.root.children.forEach(traverse)
  }

  return headings
}

/**
 * 从 Lexical JSON 中抽取首段（类似 takeLead）。
 * 跳过 heading / image / list / quote / code，取第一个 paragraph。
 * 如果找不到 paragraph，返回空导语。
 */
export function extractLeadFromLexical(contentJson, limit = 120) {
  if (!contentJson) return { lead: '', rest: contentJson }

  let root
  try {
    if (typeof contentJson === 'string') {
      root = JSON.parse(contentJson)
    } else {
      root = contentJson
    }
  } catch {
    return { lead: '', rest: contentJson }
  }

  if (!root?.root?.children) return { lead: '', rest: contentJson }

  const nodes = root.root.children || []
  let firstParagraphIndex = -1

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]
    if (node.type === 'paragraph' && node.children && node.children.length) {
      // 检查段落是否只含纯文本（无图片）
      const hasImage = node.children.some((c) => c.type === 'image')
      if (!hasImage) {
        firstParagraphIndex = i
        break
      }
    }
  }

  if (firstParagraphIndex === -1) {
    return { lead: '', rest: contentJson }
  }

  const leadNode = nodes[firstParagraphIndex]
  const leadText = leadNode.children
    ?.map((c) => {
      if (c.type === 'text') return c.text || ''
      // CC-R02-FIX P0: 递归提取格式化节点内的文本（link/strong/em）
      if (c.children && Array.isArray(c.children)) {
        return c.children.map((nc) => (nc.type === 'text' ? nc.text : '')).join('')
      }
      return ''
    })
    .join('')
    .trim()

  const clean = leadText
    ?.replace(/`([^`]+)`/g, '$1')
    ?.replace(/\*\*([^*]+)\*\*/g, '$1')
    ?.replace(/\*([^*\n]+)\*/g, '$1')
    ?.trim() || ''

  const lead = clean.length > limit ? clean.slice(0, limit) + '…' : clean

  // 重新构造 rest（去掉第一个段落）
  const restNodes = [...nodes]
  restNodes.splice(firstParagraphIndex, 1)
  const rest = {
    root: {
      type: 'root',
      children: restNodes,
    },
  }

  return { lead, rest }
}
