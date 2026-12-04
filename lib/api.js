import { isLocalMock } from './local/mock-db'
import { getSiteConfig, siteDescription, siteName } from './site-config'
import {
  localGetCategories,
  localGetCommentCount,
  localGetLinks,
  localGetOwner,
  localGetPost,
  localGetPosts,
  localGetSite,
} from './local/mock-api'

const API_BASE = process.env.MX_API_URL || 'http://127.0.0.1:2333/api/v3'

async function get(path, revalidate = 0) {
  // 不做数据缓存：后台一改，前台刷新就该变。页面本身已是 force-dynamic，本地 core 响应几毫秒。
  const res = await fetch(API_BASE + path, {
    headers: { accept: 'application/json' },
    cache: 'no-store',
  })
  if (!res.ok) {
    throw new Error(`API ${path} → ${res.status}`)
  }
  return res.json()
}

/**
 * 后端偶尔会把对象存储的地址写成 `http://localhost:2333/objects/...`（serverUrl 配错时），
 * 浏览器根本打不开。这里统一收拾一下：本地地址改成走本站的 /api/v3/objects/。
 */
export function normalizeAsset(url) {
  if (!url || typeof url !== 'string') return ''
  const s = url.trim()
  if (!s) return ''
  const m = s.match(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/.*)$/i)
  if (m) {
    const path = m[1]
    return path.startsWith('/objects/') ? `/api/v3${path}` : path
  }
  // 老的裸 IP 地址也拉回正式域名
  return s.replace(/^https?:\/\/\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?/i, '')
}

export async function getSite() {
  if (isLocalMock()) return localGetSite()
  const { data } = await get('/aggregate/site', 30)
  return {
    title: data?.seo?.title || siteName('zh'),
    description: data?.seo?.description || siteDescription('zh'),
    author: data?.user?.name || '',
    icon: normalizeAsset(data?.seo?.icon || ''),
  }
}

export async function getOwner() {
  const fallback = getSiteConfig().author?.name || ''
  if (isLocalMock()) return localGetOwner()
  try {
    const { data } = await get('/owner', 30)
    const name = data?.name || data?.display_username || data?.username || ''
    return {
      name: name || fallback,
      displayName: data?.display_username || name || fallback,
      avatar: normalizeAsset(data?.avatar || data?.image || ''),
      mail: data?.mail || '',
      introduce: data?.introduce || '',
    }
  } catch {
    return { name: fallback, displayName: fallback, avatar: '', mail: '', introduce: '' }
  }
}

export async function getPosts(size = 20) {
  if (isLocalMock()) return localGetPosts(size)
  const { data } = await get(`/posts?page=1&size=${size}`, 30)
  return (data || []).map(normalizePost)
}

/**
 * 友链：名单在后台「友链」里维护（mx-core 的 links 表）。
 * 公开接口会把审核中 / 过期 / 封禁的也吐出来（带 hide 标记），这里只留 state=0（通过）的；
 * 按加的先后排，星图自己重排位置。
 *
 * 注意：core 的 `/links` 自己有十几秒的缓存，后台刚加 / 刚删的不会立刻出现在接口里。
 * 带一个 `_=` 时间戳把它的缓存绕开——这一页本来就是每次现读的，多一次本地查询不算什么，
 * 换来的是「后台点保存、前台刷新就有」。
 */
export async function getLinks() {
  if (isLocalMock()) return localGetLinks()
  try {
    const bust = Date.now()
    const first = await get(`/links?page=1&size=50&_=${bust}`)
    let rows = first?.data || []
    const pages = Number(first?.meta?.pagination?.total_pages || 1)
    for (let p = 2; p <= pages; p += 1) {
      const more = await get(`/links?page=${p}&size=50&_=${bust}`)
      rows = rows.concat(more?.data || [])
    }
    return rows
      .filter((l) => Number(l.state) === 0 && l.name && l.url)
      .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0))
      .map((l) => ({
        id: String(l.id),
        title: String(l.name).trim(),
        url: String(l.url).trim(),
        desc: (l.description || '').trim(),
      }))
  } catch {
    return []
  }
}

export async function getCategories() {
  if (isLocalMock()) return localGetCategories()
  const { data } = await get('/categories?page=1&size=50', 60)
  const map = new Map()
  for (const c of data || []) map.set(String(c.id), c)
  return map
}

export async function getPost(categorySlug, slug) {
  if (isLocalMock()) return localGetPost(categorySlug, slug)
  const { data } = await get(
    `/posts/${encodeURIComponent(categorySlug)}/${encodeURIComponent(slug)}`,
    30
  )
  if (data) {
    data.images = (data.images || []).map(normalizeAsset)
  }
  return data
}

export async function getCommentCount(refId) {
  if (isLocalMock()) return localGetCommentCount(refId)
  try {
    const res = await fetch(`${API_BASE}/comments/ref/${refId}?page=1&size=1`, {
      headers: { accept: 'application/json' },
      next: { revalidate: 30 },
    })
    const json = await res.json()
    return json?.meta?.pagination?.total ?? 0
  } catch {
    return 0
  }
}

function normalizePost(p) {
  return {
    id: String(p.id),
    title: p.title || '无题',
    slug: p.slug,
    summary: p.summary || '',
    text: p.text || '',
    tags: p.tags || [],
    categoryId: String(p.category_id || p.categoryId || ''),
    createdAt: p.created_at || p.createdAt || null,
    // 第二阶段补：sitemap 要它算 lastmod，原来这里没有这个字段，
    // 结果 sitemap 的 <lastmod> 永远等于创建时间，改过正文也看不出来。
    modifiedAt: p.modified_at || p.modifiedAt || null,
    readCount: p.read_count || 0,
  }
}

export function computeStats(posts) {
  const charCount = posts.reduce((sum, p) => {
    // 从文章索引来的行没带正文，只有算好的字数；两条路都认
    if (typeof p.charCount === 'number') return sum + p.charCount
    return sum + (p.text || '').replace(/\s/g, '').length
  }, 0)
  const dates = posts.map((p) => new Date(p.createdAt).getTime()).filter((t) => !Number.isNaN(t))
  const first = dates.length ? Math.min(...dates) : Date.now()
  const days = Math.max(1, Math.round((Date.now() - first) / 86400000) + 1)
  return { postCount: posts.length, charCount, days }
}

export function postPath(post, categories) {
  const cat = categories.get(post.categoryId)
  return cat ? `/posts/${cat.slug}/${post.slug}` : `/posts/essay/${post.slug}`
}
