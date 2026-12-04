/**
 * 文章索引：只取「列表用得着的那几列」，不把正文拉过来。
 *
 * 为什么要有这个文件：
 *   mx-core 的公开列表接口 `/posts` 有两点不能改（是后端的事）：
 *     1. `size` 最大 100，但实际只发 50 条（实测 size=100 返回 pagination.size=50）；
 *     2. 不管要不要正文，每一行都带着完整 `text`。
 *   于是「列出全部已发布文章」「在第 500 篇里搜一个词」这两件事，
 *   走接口只能看到前 50 篇，sitemap / 上下篇 / 首页总数 / 文稿页搜索
 *   在超过 50 篇之后都会悄悄少东西——不报错，只是不全。
 *
 *   前端本来就直连 PG 读 AI 表、留言、一言（lib/db.js 那一个连接池），
 *   所以这里也直读 posts：同库、同用户、只读，拿到的字段跟接口一致。
 *
 * 失败时怎么办（重要，别把缺失当成完整）：
 *   - 拿不到库（本机预览、PG 挂了、凭据读不到）→ 退回接口前 50 篇，
 *     但返回值里 `complete: false`、`source: 'api'` 会一路传到页面上，
 *     页面必须显式说「只读到最近 50 篇」，不能把 50 当成全部。
 *   - 接口也拿不到 → `rows: []`、`complete: false`、`source: 'none'`，
 *     页面上写「文字暂时读不到」，不写「还没有写」。
 */

import { getPool } from './db'

export const PAGE_SIZE = 20

let warnedDb = false
function warnOnce(where, error) {
  if (warnedDb) return
  warnedDb = true
  try {
    console.warn(`[yehang] 文章索引降级（${where}）：${error?.message || error}`)
  } catch {}
}

async function poolOrNull() {
  try {
    return await getPool()
  } catch (error) {
    warnOnce('getPool', error)
    return null
  }
}

function rowToPost(r) {
  return {
    id: String(r.id),
    title: r.title || '无题',
    slug: r.slug,
    summary: r.summary || '',
    text: r.text || '',
    categoryId: String(r.category_id || ''),
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
    modifiedAt: r.modified_at ? new Date(r.modified_at).toISOString() : null,
    charCount: Number(r.char_count || 0),
    tags: Array.isArray(r.tags) ? r.tags : [],
  }
}

/** 接口兜底时也把字段补齐成索引行的样子（只在降级路径用） */
function apiRowToPost(p) {
  return {
    id: String(p.id),
    title: p.title || '无题',
    slug: p.slug,
    summary: p.summary || '',
    text: p.text || '',
    categoryId: String(p.categoryId || ''),
    createdAt: p.createdAt || null,
    modifiedAt: p.modifiedAt || null,
    charCount: String(p.text || '').replace(/\s/g, '').length,
    tags: Array.isArray(p.tags) ? p.tags : [],
  }
}

async function apiFallback() {
  const { getPosts } = await import('./api')
  return (await getPosts(50)).map(apiRowToPost)
}

/**
 * 全部已发布文章，按 core 的顺序（置顶在前，再按创建时间新到旧）。
 * 只回列表用得着的列：id / title / slug / 分类 / 时间 / 字数 / 标签。
 * 要正文的地方仍然走 getPostBodies() 或 getPost()，不在这里塞第二份正文。
 *
 * @returns {{ rows: object[], complete: boolean, source: 'db'|'api'|'none' }}
 */
export async function getPostIndex() {
  const pool = await poolOrNull()
  if (pool) {
    try {
      const { rows } = await pool.query(
        `select id, title, slug, summary, category_id, created_at, modified_at, tags,
                coalesce(char_length(regexp_replace(coalesce(text, ''), '\\s', '', 'g')), 0)::int as char_count
           from posts
          where is_published = true
          order by pin_at desc nulls last, created_at desc nulls last`
      )
      return { rows: rows.map(rowToPost), complete: true, source: 'db' }
    } catch (error) {
      warnOnce('post-index', error)
    }
  }

  try {
    const rows = await apiFallback()
    return { rows, complete: false, source: 'api' }
  } catch (error) {
    warnOnce('post-index-api', error)
    return { rows: [], complete: false, source: 'none' }
  }
}

/**
 * 按 id 取正文（首页最近几篇、一言的收尾句用）。
 * 只取点名的这几篇，不是把前 50 篇正文整包拉下来。
 *
 * @returns {Promise<Map<string, object>>} id → { id,title,slug,summary,text,... }
 */
export async function getPostBodies(ids = []) {
  const list = [...new Set((ids || []).map((id) => String(id)).filter(Boolean))]
  if (!list.length) return new Map()

  const pool = await poolOrNull()
  if (pool) {
    try {
      const { rows } = await pool.query(
        `select id, title, slug, summary, text, category_id, created_at, modified_at, tags,
                coalesce(char_length(regexp_replace(coalesce(text, ''), '\\s', '', 'g')), 0)::int as char_count
           from posts
          where is_published = true and id = any($1)`,
        [list]
      )
      return new Map(rows.map((r) => [String(r.id), rowToPost(r)]))
    } catch (error) {
      warnOnce('post-bodies', error)
    }
  }

  // 降级：接口只给前 50 篇，能找到几篇算几篇；找不到的由调用方显示缺省
  try {
    const rows = await apiFallback()
    return new Map(rows.filter((p) => list.includes(p.id)).map((p) => [p.id, p]))
  } catch {
    return new Map()
  }
}

/**
 * 文稿页左边那根「写过的夜」竖轴用的日期。
 *
 * 老页面是把「取到的 50 篇」逐条画点；篇数一过 50，轴就只画到第 50 篇，
 * 而每篇都画点的话，1000 篇就是 1000 个 DOM 节点、一条比屏幕还长的轴。
 * 这里只取日期（不取正文），篇数多于 MAX_RAIL 时按时间均匀抽样；
 * 篇数不多时就是全部——9 篇的页面看起来跟原来一模一样。
 */
export const MAX_RAIL = 60

function sampleEvenly(list, max) {
  if (list.length <= max) return list
  const out = []
  for (let i = 0; i < max; i += 1) {
    out.push(list[Math.round((i * (list.length - 1)) / (max - 1))])
  }
  return out
}

export async function getPostRail(max = MAX_RAIL) {
  const pool = await poolOrNull()
  if (pool) {
    try {
      const { rows } = await pool.query(
        'select created_at from posts where is_published order by created_at desc'
      )
      const dates = rows
        .map((r) => (r.created_at ? new Date(r.created_at).toISOString() : null))
        .filter(Boolean)
      return { dates: sampleEvenly(dates, max), complete: true }
    } catch (error) {
      warnOnce('post-rail', error)
    }
  }

  try {
    const rows = await apiFallback()
    return {
      dates: sampleEvenly(rows.map((p) => p.createdAt).filter(Boolean), max),
      complete: false,
    }
  } catch {
    return { dates: [], complete: false }
  }
}

/** 首页 / 关于页那句「一共 N 篇、M 字」：一条聚合查询，不拉正文 */export async function getPostStats() {
  const pool = await poolOrNull()
  if (pool) {
    try {
      const { rows } = await pool.query(
        `select count(*)::int as posts,
                coalesce(sum(char_length(regexp_replace(coalesce(text, ''), '\\s', '', 'g'))), 0)::bigint as chars
           from posts where is_published = true`
      )
      const row = rows[0] || {}
      return { postCount: Number(row.posts || 0), charCount: Number(row.chars || 0), complete: true, source: 'db' }
    } catch (error) {
      warnOnce('post-stats', error)
    }
  }

  try {
    const rows = await apiFallback()
    return {
      postCount: rows.length,
      charCount: rows.reduce((sum, p) => sum + (p.charCount || 0), 0),
      complete: false,
      source: 'api',
    }
  } catch {
    return { postCount: 0, charCount: 0, complete: false, source: 'none' }
  }
}

function escapeLike(value) {
  return String(value).replace(/[\\%_]/g, (ch) => `\\${ch}`)
}

function normalizePage(raw, pageCount) {
  const n = Number.parseInt(String(raw ?? '1'), 10)
  if (!Number.isFinite(n) || n < 1) return 1
  return Math.min(n, Math.max(1, pageCount))
}

/**
 * 文稿页一页的数据。
 *
 * 搜索 / 标签 / 排序都在库里做（不是只搜当前这一页）：
 *   - 搜索覆盖标题、作者摘要、正文（ILIKE，篇数以千计时也有 GIN/btree 之外的顺序扫描，
 *     1000 篇实测个位数毫秒）；
 *   - 标签计数是全部已发布文章的计数，不随当前页变；
 *   - 排序只有「最新 / 最早」两种，跟原来前端一致（按创建时间，置顶不参与列表排序）。
 *
 * 拿不到库时退回接口前 50 篇，在内存里过滤/分页，并标 complete:false。
 *
 * @returns {{
 *   items: object[], total: number, page: number, pageCount: number, pageSize: number,
 *   tags: [string, number][], stats: {postCount:number,charCount:number,complete:boolean},
 *   complete: boolean, source: 'db'|'api'|'none'
 * }}
 */
export async function getPostsPage({ q = '', tag = '', sort = 'new', page = 1, pageSize = PAGE_SIZE } = {}) {
  const query = String(q || '').trim().slice(0, 100)
  const tagName = String(tag || '').trim()
  const order = sort === 'old' ? 'asc' : 'desc'
  const size = Math.min(Math.max(Number(pageSize) || PAGE_SIZE, 1), 50)

  const pool = await poolOrNull()
  if (pool) {
    try {
      const where = ['is_published = true']
      const values = []
      if (query) {
        values.push(`%${escapeLike(query)}%`)
        const n = values.length
        where.push(
          `(title ilike $${n} escape '\\' or coalesce(summary, '') ilike $${n} escape '\\' or coalesce(text, '') ilike $${n} escape '\\')`
        )
      }
      if (tagName) {
        values.push(tagName)
        where.push(`$${values.length} = any(tags)`)
      }
      const clause = where.join(' and ')

      const [countRes, statsRes, tagsRes] = await Promise.all([
        pool.query(`select count(*)::int as n from posts where ${clause}`, values),
        pool.query(
          `select count(*)::int as posts,
                  coalesce(sum(char_length(regexp_replace(coalesce(text, ''), '\\s', '', 'g'))), 0)::bigint as chars
             from posts where is_published = true`
        ),
        pool.query(
          `select tag, count(*)::int as n
             from posts p, unnest(p.tags) as tag
            where p.is_published
            group by tag
            order by n desc, tag asc`
        ),
      ])

      const total = Number(countRes.rows[0]?.n || 0)
      const pageCount = Math.max(1, Math.ceil(total / size))
      const current = normalizePage(page, pageCount)
      const offset = (current - 1) * size

      const { rows } = await pool.query(
        `select id, title, slug, summary, text, category_id, created_at, modified_at, tags,
                coalesce(char_length(regexp_replace(coalesce(text, ''), '\\s', '', 'g')), 0)::int as char_count
           from posts
          where ${clause}
          order by created_at ${order}, id ${order}
          limit ${size} offset ${offset}`,
        values
      )

      const stats = {
        postCount: Number(statsRes.rows[0]?.posts || 0),
        charCount: Number(statsRes.rows[0]?.chars || 0),
        complete: true,
      }
      const tags = tagsRes.rows.map((r) => [String(r.tag), Number(r.n || 0)])

      return {
        items: rows.map(rowToPost),
        total,
        page: current,
        pageCount,
        pageSize: size,
        tags,
        stats,
        complete: true,
        source: 'db',
      }
    } catch (error) {
      warnOnce('posts-page', error)
    }
  }

  // ── 降级：接口前 50 篇，在内存里过滤/排序/分页 ─────────────────────
  try {
    const all = await apiFallback()
    const qLower = query.toLowerCase()
    let list = all.filter((item) => {
      if (tagName && !item.tags.includes(tagName)) return false
      if (!qLower) return true
      return (
        String(item.title || '').toLowerCase().includes(qLower) ||
        String(item.summary || '').toLowerCase().includes(qLower) ||
        String(item.text || '').toLowerCase().includes(qLower) ||
        item.tags.some((t) => String(t).toLowerCase().includes(qLower))
      )
    })
    list = [...list].sort((a, b) => {
      const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      return order === 'asc' ? diff : -diff
    })
    const total = list.length
    const pageCount = Math.max(1, Math.ceil(total / size))
    const current = normalizePage(page, pageCount)
    const items = list.slice((current - 1) * size, current * size)

    const counts = new Map()
    for (const item of all) for (const t of item.tags) counts.set(t, (counts.get(t) || 0) + 1)
    const tags = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))

    return {
      items,
      total,
      page: current,
      pageCount,
      pageSize: size,
      tags,
      stats: {
        postCount: all.length,
        charCount: all.reduce((sum, p) => sum + (p.charCount || 0), 0),
        complete: false,
      },
      complete: false,
      source: 'api',
    }
  } catch {
    return {
      items: [],
      total: 0,
      page: 1,
      pageCount: 1,
      pageSize: size,
      tags: [],
      stats: { postCount: 0, charCount: 0, complete: false },
      complete: false,
      source: 'none',
    }
  }
}

/** 索引里找上一篇 / 下一篇：列表按新到旧，所以前一条更新、后一条更早 */
export function neighbours(index, postId) {
  const rows = Array.isArray(index) ? index : index?.rows || []
  const i = rows.findIndex((p) => String(p.id) === String(postId))
  if (i < 0) return { prev: null, next: null }
  return { prev: rows[i - 1] || null, next: rows[i + 1] || null }
}
