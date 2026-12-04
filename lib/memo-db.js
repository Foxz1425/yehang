import { getPool } from './db'
import { isLocalMock } from './local/mock-db'
import { needsTranslation, translateMemos } from './memo-i18n'

/**
 * 留言板（站点 v51）：不再自己开表，直接挂在 mx-core 的评论上。
 *
 * 为什么改：自建的 yehang_memo 后台看不见，站长没法回复。现在留言是「留言板」这个
 * 页面实体（pages 表里 slug='guestbook'）下面的评论——
 *   · 访客在站上发 → 进 comments（ref_type='page'）
 *   · 站长在后台「评论」里回复 → 就是这条留言的 reply
 *   · 前端只读，把 replies 一起渲染出来
 * 译文缓存另开一张 yehang_comment_i18n，按评论 id 存。
 */

const CORE = process.env.MX_API_URL || 'http://127.0.0.1:2333/api/v3'

// demo 模式没有 core，留言只留在进程内存里，刷新页面还在、重启就清空。
const demoMemos = []

// 留言板的 page 实体由站长在后台建，slug 固定为 guestbook。
// 不写死任何生产 id：第一次用的时候按 slug 查一次，查不到就把留言板当成未开通。
let guestbookIdPromise = null

async function guestbookPageId() {
  if (process.env.YEHANG_GUESTBOOK_PAGE_ID) return String(process.env.YEHANG_GUESTBOOK_PAGE_ID)
  if (!guestbookIdPromise) {
    guestbookIdPromise = (async () => {
      const pool = await getPool()
      if (!pool) return null
      const { rows } = await pool.query('select id from pages where slug = $1 limit 1', ['guestbook'])
      return rows[0]?.id ? String(rows[0].id) : null
    })().catch(() => null)
  }
  return guestbookIdPromise
}

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

async function core(path, init = {}) {
  const res = await fetch(CORE + path, {
    ...init,
    cache: 'no-store',
    headers: {
      accept: 'application/json',
      'user-agent': UA,
      ...(init.headers || {}),
    },
    signal: AbortSignal.timeout(10000),
  })
  const json = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, json }
}

const toEntry = (c) => ({
  id: String(c.id),
  author: c.author || '',
  text: c.text || '',
  at: c.created_at || null,
  owner: !!c.is_owner_reply,
  i18n: null,
})

/** 缺译文的补齐：评论（含回复）统一按 id 缓存在 yehang_comment_i18n */
async function withTranslations(items) {
  const entries = []
  for (const item of items) {
    entries.push(item)
    for (const reply of item.replies || []) entries.push(reply)
  }
  if (!entries.length) return

  let pool = null
  let cached = {}
  try {
    pool = await getPool()
    if (pool) {
      const { rows } = await pool.query(
        'select comment_id, i18n from yehang_comment_i18n where comment_id = any($1)',
        [entries.map((entry) => entry.id)]
      )
      for (const row of rows) cached[row.comment_id] = row.i18n
    }
  } catch {}

  for (const entry of entries) {
    if (cached[entry.id] && !needsTranslation(cached[entry.id])) entry.i18n = cached[entry.id]
  }

  const need = entries.filter((entry) => !entry.i18n && entry.text)
  if (!need.length) return

  const got = await translateMemos(need.map((entry) => ({ id: entry.id, text: entry.text })))
  for (const entry of need) {
    const one = got[entry.id]
    if (!one) continue
    entry.i18n = one
    if (pool) {
      pool
        .query(
          `insert into yehang_comment_i18n (comment_id, i18n) values ($1, $2)
           on conflict (comment_id) do update set i18n = excluded.i18n, updated_at = now()`,
          [entry.id, one]
        )
        .catch(() => {})
    }
  }
}

/**
 * 读：直接查 comments（跟 core 同一张表），把回复按 parent_comment_id 拼回去。
 * 走库不走接口，是因为公开接口的列表默认不带 replies（reply_window 只给计数）。
 */
export async function listMemo(size = 20) {
  const pool = await getPool()
  if (!pool) return []
  const pageId = await guestbookPageId()
  if (!pageId) return []

  const { rows } = await pool.query(
    `select id, author, text, created_at, parent_comment_id, is_owner_reply, is_deleted
       from comments
      where ref_type = 'page' and ref_id = $1 and coalesce(moderation_status, 'approved') <> 'rejected'
      order by created_at asc`,
    [pageId]
  )

  const map = new Map()
  for (const r of rows) {
    if (r.is_deleted) continue
    map.set(String(r.id), { ...toEntry(r), parent: r.parent_comment_id ? String(r.parent_comment_id) : null, replies: [] })
  }

  const items = []
  for (const entry of map.values()) {
    if (entry.parent && map.has(entry.parent)) map.get(entry.parent).replies.push(entry)
    else items.push(entry)
  }

  items.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
  let trimmed = items.slice(0, Math.min(Math.max(size, 1), 50))
  if (isLocalMock() && demoMemos.length) {
    trimmed = [...demoMemos, ...trimmed].slice(0, Math.min(Math.max(size, 1), 50))
  }

  await withTranslations(trimmed)
  return trimmed
}

export async function addMemo({ author, mail, text }) {
  if (isLocalMock()) {
    const item = {
      id: `demo-${Date.now()}`,
      author,
      text,
      at: new Date().toISOString(),
      owner: false,
      i18n: null,
      replies: [],
    }
    demoMemos.unshift(item)
    if (demoMemos.length > 49) demoMemos.pop()
    return item
  }

  const pageId = await guestbookPageId()
  if (!pageId) {
    const error = new Error('留言板还没开通：请先在后台新建一个 slug 为 guestbook 的页面')
    error.status = 503
    throw error
  }
  const { ok, json } = await core(`/comments/guest/${pageId}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: process.env.SITE_URL || 'http://localhost:3000',
    },
    body: JSON.stringify({ author, mail, text }),
  })
  if (!ok) {
    const message = json?.message || json?.error?.message || json?.error || '没存上'
    const error = new Error(typeof message === 'string' ? message : '没存上')
    error.status = json?.statusCode || 400
    throw error
  }

  const item = { ...toEntry(json.data || {}), replies: [] }
  await withTranslations([item])
  return item
}

// 一言（书里的那些句子）v92 起搬去 lib/quote-db.js：来源是后台的「页面 · 一言的句子」，
// 不再走这一张表；老表 yehang_quote 留在那儿当兜底，别删。
