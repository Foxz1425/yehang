import { getPool } from './db'
import { quoteFingerprint, QUOTE_LANGS } from './post-quotes.mjs'
import { syncedLangs, blockedLangs } from './post-quote-langs.mjs'

export { syncedLangs, blockedLangs }

/**
 * 原创摘句的已同步译文（510）。
 *
 * 后台任务把「一篇稿子收尾两句」的中文原句，按文章 + 语言从 ai_translations 的全文里
 * 定位出对应片段，写进 yehang_post_quote_i18n；前台只在这里读缓存。
 *
 * 前台绝不调用模型：查不到就回退到 lib/quote-i18n.mjs 的旧对照，再查不到就保留中文。
 * 只取 status 是 synced / manual 的行——unmatched / failed / missing / removed 一律不算已同步。
 */

const TABLE = 'yehang_post_quote_i18n'

/** [{ postId, zh }] → Map("postId:zhHash" → { ja, ko, en }) */
export async function getSyncedPostQuotes(pairs) {
  const wanted = new Map()
  for (const item of pairs || []) {
    if (!item || !item.postId || !item.zh) continue
    const postId = String(item.postId)
    if (!wanted.has(postId)) wanted.set(postId, new Set())
    wanted.get(postId).add(quoteFingerprint(item.zh))
  }
  if (!wanted.size) return new Map()

  try {
    const pool = await getPool()
    if (!pool) return new Map()
    const postIds = [...wanted.keys()]
    const { rows } = await pool.query(
      `select post_id, zh_hash, lang, translation
         from ${TABLE}
        where post_id = any($1::text[])
          and status in ('synced', 'manual')
          and translation is not null`,
      [postIds]
    )
    const out = new Map()
    for (const row of rows) {
      const hashes = wanted.get(String(row.post_id))
      if (!hashes || !hashes.has(row.zh_hash)) continue
      if (!QUOTE_LANGS.includes(row.lang)) continue
      const translation = String(row.translation || '').trim()
      if (!translation) continue
      const key = `${row.post_id}:${row.zh_hash}`
      if (!out.has(key)) out.set(key, {})
      out.get(key)[row.lang] = translation
    }
    return out
  } catch {
    // 表还没建、库连不上、权限不对：页面照常，回退旧对照（不抛错、不阻塞渲染）
    return new Map()
  }
}

/** 从上面的 Map 里取一句的译文；没有就返回 null（实现见 lib/post-quote-langs.mjs） */

/**
 * 这些 (post, 中文句, 语言) 在表里已经有一行、但不是 synced/manual。
 *
 * 用途：前台只在「表里完全没有这一行」时才回退 lib/quote-i18n.mjs 的旧手写对照。
 * 如果 510 已经明确判了 unmatched / failed / missing / removed，旧对照可能对应的是
 * 改稿前的译文，不能拿来冒充当前译文——宁可留中文（坑 71 的延伸）。
 *
 * 返回 Map("postId:zhHash" → Set(lang))。
 */
export async function getBlockedPostQuotes(pairs) {
  const wanted = new Map()
  for (const item of pairs || []) {
    if (!item || !item.postId || !item.zh) continue
    const postId = String(item.postId)
    if (!wanted.has(postId)) wanted.set(postId, new Set())
    wanted.get(postId).add(quoteFingerprint(item.zh))
  }
  if (!wanted.size) return new Map()

  try {
    const pool = await getPool()
    if (!pool) return new Map()
    const { rows } = await pool.query(
      `select post_id, zh_hash, lang
         from ${TABLE}
        where post_id = any($1::text[])
          and status not in ('synced', 'manual')`,
      [[...wanted.keys()]]
    )
    const out = new Map()
    for (const row of rows) {
      const hashes = wanted.get(String(row.post_id))
      if (!hashes || !hashes.has(row.zh_hash)) continue
      if (!QUOTE_LANGS.includes(row.lang)) continue
      const key = `${row.post_id}:${row.zh_hash}`
      if (!out.has(key)) out.set(key, new Set())
      out.get(key).add(row.lang)
    }
    return out
  } catch {
    return new Map()
  }
}

/** 某一句的哪些语言被明确标为「不可用」，前台不应回退旧对照（实现见 post-quote-langs.mjs） */
