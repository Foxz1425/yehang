/**
 * 本地研发用的数据层（只在 YEHANG_LOCAL_MOCK=1 时启用）。
 *
 * 目的：让页面代码、SQL 形状、取数分支都保持原样，只把「数据库」换成本地
 * fixtures。这样首页、文稿页、文章页、四语、一点一言、留言都能在没有生产库、
 * 没有生产接口的情况下跑起来。
 *
 * 边界：
 *   - 只在 process.env.YEHANG_DEMO === '1' 时返回 mock pool；
 *   - 不读任何私有配置，不建立任何网络连接；
 *   - 写操作（喜欢、译文缓存）只写内存，进程退出即消失；
 *   - 遇到没覆盖到的 SQL 会抛错，让人立刻发现，而不是悄悄返回空数据。
 */

import {
  posts,
  translations,
  summaries,
  insights,
  pages,
  comments,
  commentI18n,
  likeRows,
  legacyQuotes,
  quoteI18nRows,
  postQuoteRows,
} from '../../mock/fixtures.js'

export function isLocalMock() {
  // 模板的开关叫 YEHANG_DEMO；旧名 YEHANG_LOCAL_MOCK 留着兼容一版
  const value = process.env.YEHANG_DEMO ?? process.env.YEHANG_LOCAL_MOCK
  return value === '1'
}

const clone = (value) => JSON.parse(JSON.stringify(value))
const charCount = (text) => String(text || '').replace(/\s/g, '').length

/** 和真实查询一样：created_at 倒序；同一天按 id 倒序（fixtures 用数字 id）。 */
function byDateDesc(a, b) {
  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime() || Number(b.id) - Number(a.id)
}

function postRow(post) {
  return { ...post, char_count: charCount(post.text) }
}

function publishedPosts() {
  return posts.filter((post) => post.is_published !== false).map(postRow)
}

/** getPostsPage / 计数共用：q 是 `%关键词%`，tag 是精确标签。 */
function filterPosts(rows, params = []) {
  let q = ''
  let tag = ''
  for (const value of params) {
    if (typeof value !== 'string') continue
    if (value.startsWith('%') && value.endsWith('%')) q = value.slice(1, -1)
    else tag = value
  }
  const needle = q.toLowerCase()
  return rows.filter((row) => {
    if (tag && !(row.tags || []).includes(tag)) return false
    if (!needle) return true
    return (
      String(row.title || '').toLowerCase().includes(needle) ||
      String(row.summary || '').toLowerCase().includes(needle) ||
      String(row.text || '').toLowerCase().includes(needle) ||
      (row.tags || []).some((t) => String(t).toLowerCase().includes(needle))
    )
  })
}

function queryPosts(sql, params) {
  const all = publishedPosts()

  // 标签计数：select tag, count(*) from posts p, unnest(p.tags) as tag …
  if (sql.includes('unnest(p.tags)')) {
    const counts = new Map()
    for (const post of all) {
      for (const tag of post.tags || []) counts.set(tag, (counts.get(tag) || 0) + 1)
    }
    const rows = [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'zh'))
      .map(([tag, n]) => ({ tag, n }))
    return { rows }
  }

  // getPostBodies：where id = any($1)
  if (sql.includes('id = any($1)')) {
    const ids = new Set((params[0] || []).map(String))
    return { rows: all.filter((post) => ids.has(String(post.id))) }
  }

  // getPostRail：只取日期
  if (/select created_at from posts/i.test(sql)) {
    return { rows: [...all].sort(byDateDesc).map((post) => ({ created_at: post.created_at })) }
  }

  // getPostStats / getPostsPage 的统计：count + chars
  if (sql.includes('count(*)::int as posts')) {
    return {
      rows: [
        {
          posts: all.length,
          chars: all.reduce((sum, post) => sum + (post.char_count || 0), 0),
        },
      ],
    }
  }

  // getPostsPage 的计数：where … count(*) as n
  if (sql.includes('count(*)::int as n')) {
    return { rows: [{ n: filterPosts(all, params).length }] }
  }

  // getPostIndex：order by pin_at desc nulls last, created_at desc
  if (sql.includes('order by pin_at')) {
    const rows = [...all].sort((a, b) => {
      const ap = a.pin_at ? new Date(a.pin_at).getTime() : 0
      const bp = b.pin_at ? new Date(b.pin_at).getTime() : 0
      return bp - ap || byDateDesc(a, b)
    })
    return { rows }
  }

  // getPostsPage 的当页查询：order by created_at asc|desc … limit N offset M
  const order = /order by created_at\s+(asc|desc)/i.exec(sql)?.[1]?.toLowerCase() === 'asc' ? 'asc' : 'desc'
  const limit = Number(/limit\s+(\d+)/i.exec(sql)?.[1] || all.length)
  const offset = Number(/offset\s+(\d+)/i.exec(sql)?.[1] || 0)
  const filtered = filterPosts(all, params).sort((a, b) => {
    const diff = new Date(a.created_at).getTime() - new Date(b.created_at).getTime() || Number(a.id) - Number(b.id)
    return order === 'asc' ? diff : -diff
  })
  return { rows: filtered.slice(offset, offset + limit) }
}

function queryTranslations(sql, params) {
  if (sql.includes("ref_type = 'page'")) {
    const id = String(params[0] || '')
    const rows = translations
      .filter((t) => t.ref_type === 'page' && String(t.ref_id) === id && String(t.text || '').trim())
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map((t) => ({ lang: t.lang, text: t.text }))
    return { rows }
  }

  const titlesOnly = sql.includes("''::text as text")
  const oneId = sql.includes('ref_id = $1') ? String(params[0] || '') : ''
  const byIds = sql.includes('ref_id = any($1)')
  const ids = byIds ? new Set((params[0] || []).map(String)) : null
  const rows = translations
    .filter((t) => t.ref_type === 'post')
    .filter((t) => (oneId ? String(t.ref_id) === oneId : true))
    .filter((t) => !ids || ids.has(String(t.ref_id)))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((t) => ({
      ref_id: String(t.ref_id),
      lang: t.lang,
      title: t.title || '',
      text: titlesOnly ? '' : t.text || '',
    }))
  return { rows }
}

function queryLikeState(sql, params) {
  if (sql.includes('bool_or')) {
    const key = String(params[0] || '')
    return {
      rows: [
        {
          count: likes.length,
          liked: likes.some((row) => row.visitor_hash === key),
        },
      ],
    }
  }
  if (/select count\(\*\)::int as count from yehang_like$/i.test(sql.trim())) {
    return { rows: [{ count: likes.length }] }
  }
  return null
}

let likes = clone(likeRows)
let nextLikeId = likes.length + 1
let commentI18nRows = clone(commentI18n)
let quoteI18n = clone(quoteI18nRows)

async function query(sql, params = []) {
  const s = String(sql || '').replace(/\s+/g, ' ').trim()
  const p = params || []

  if (s.includes(' from posts')) return queryPosts(s, p)

  if (s.includes(' from pages')) {
    const slug = String(p[0] || '')
    return { rows: pages.filter((page) => page.slug === slug).map(({ id, title, text }) => ({ id: String(id), title, text })) }
  }

  // addQuote 的兜底：先追加到「一言的句子」那一页；找不到再写老表。
  if (s.startsWith('update pages')) {
    const suffix = String(p[0] || '')
    const slug = String(p[1] || '')
    const page = pages.find((row) => row.slug === slug)
    if (!page) return { rows: [], rowCount: 0 }
    page.text = `${String(page.text || '').replace(/\s+$/, '')}\n${suffix.replace(/^\n/, '')}\n`
    return { rows: [], rowCount: 1 }
  }

  if (s.startsWith('insert into yehang_quote ')) {
    const row = { id: String(legacyQuotes.length + 1), text: p[0], author: p[1], source: p[2] }
    legacyQuotes.push(row)
    return { rows: [{ id: row.id }], rowCount: 1 }
  }

  if (s.includes(' from ai_translations')) return queryTranslations(s, p)

  if (s.includes(' from ai_summaries')) {
    const id = String(p[0] || '')
    return {
      rows: summaries
        .filter((row) => String(row.ref_id) === id)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map(({ lang, summary }) => ({ lang, summary })),
    }
  }

  if (s.includes(' from ai_insights')) {
    const id = String(p[0] || '')
    return {
      rows: insights
        .filter((row) => String(row.ref_id) === id && row.is_translation === false)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map(({ lang, content }) => ({ lang, content })),
    }
  }

  if (s.includes(' from comments')) {
    const id = String(p[0] || '')
    return {
      rows: comments.filter((row) => row.ref_type === 'page' && String(row.ref_id) === id),
    }
  }

  if (s.includes('yehang_comment_i18n')) {
    if (s.startsWith('insert')) {
      const [commentId, i18n] = p
      const found = commentI18nRows.find((row) => String(row.comment_id) === String(commentId))
      if (found) found.i18n = i18n
      else commentI18nRows.push({ comment_id: String(commentId), i18n })
      return { rows: [], rowCount: 1 }
    }
    const ids = new Set((p[0] || []).map(String))
    return {
      rows: commentI18nRows.filter((row) => ids.has(String(row.comment_id))),
    }
  }

  if (s.startsWith('insert into yehang_like')) {
    likes.push({ id: nextLikeId++, ip_hash: p[0], visitor_hash: p[1] })
    return { rows: [], rowCount: 1 }
  }
  // 老票认领的 update 里带子查询，先于下面的 from 判断处理
  if (s.startsWith('update yehang_like')) return { rows: [], rowCount: 0 }

  if (s.includes(' from yehang_like')) {
    const state = queryLikeState(s, p)
    if (state) return state
  }

  if (s.includes(' from yehang_quote_i18n')) {
    if (s.startsWith('insert')) {
      const [hash, zh, i18n] = p
      const found = quoteI18n.find((row) => row.hash === hash)
      if (found) Object.assign(found, { zh, i18n })
      else quoteI18n.push({ hash, zh, i18n })
      return { rows: [], rowCount: 1 }
    }
    const hashes = new Set(p[0] || [])
    return { rows: quoteI18n.filter((row) => hashes.has(row.hash)) }
  }

  if (s.includes(' from yehang_quote ')) {
    const limit = Number(p[0] || legacyQuotes.length)
    return { rows: legacyQuotes.slice(0, limit) }
  }

  if (s.includes(' from yehang_post_quote_i18n')) {
    const ids = new Set((p[0] || []).map(String))
    const onlySynced = s.includes("status in ('synced', 'manual')")
    return {
      rows: postQuoteRows.filter(
        (row) =>
          ids.has(String(row.post_id)) &&
          (onlySynced ? ['synced', 'manual'].includes(row.status) : !['synced', 'manual'].includes(row.status))
      ),
    }
  }

  throw new Error(`[mock-db] 未覆盖的查询：${s.slice(0, 160)}`)
}

let pool = null

export function getMockPool() {
  if (!pool) {
    pool = {
      query,
      end: async () => {},
    }
  }
  return pool
}
