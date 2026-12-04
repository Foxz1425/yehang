// 站点地图（v97，第二阶段修）：七个固定页 + 每一篇已发布的稿子。
// 和 feed.xml 一样每次现取（force-dynamic），后台发完文刷新就在，不用发版。
//
// 第二阶段改了两处（都是实测出来的真问题）：
//   1. 原来写 getPosts(60)。公开接口实际最多只给 50 条（size 上限 50），
//      文章超过 50 篇以后 sitemap 会悄悄少一半，而且没有任何报错。
//      现在走 lib/post-index.js 直读库，多少篇就是多少篇。
//   2. 原来读 post.modifiedAt，但 lib/api.js 的 normalizePost 根本不放这个字段，
//      所以 lastmod 永远等于创建时间——改过正文的文章，抓取端不知道它变了。
//      现在索引带 modifiedAt，优先用它。
import { getPostIndex } from '../../lib/post-index'
import { getCategories } from '../../lib/api'
import { isOn, siteUrl } from '../../lib/site-config'

export const dynamic = 'force-dynamic'

const SITE_URL = siteUrl()

const PAGES = [
  { path: '/', changefreq: 'daily', priority: '1.0', feature: null },
  { path: '/posts', changefreq: 'daily', priority: '0.9', feature: 'posts' },
  { path: '/says', changefreq: 'weekly', priority: '0.7', feature: 'says' },
  { path: '/log', changefreq: 'weekly', priority: '0.5', feature: 'log' },
  { path: '/links', changefreq: 'weekly', priority: '0.5', feature: 'links' },
  { path: '/memo', changefreq: 'weekly', priority: '0.5', feature: 'memo' },
  { path: '/about', changefreq: 'monthly', priority: '0.6', feature: null },
]

function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function day(iso) {
  const d = iso ? new Date(iso) : null
  if (!d || Number.isNaN(d.valueOf())) return ''
  return d.toISOString().slice(0, 10)
}

export async function GET() {
  let index = { rows: [], complete: false, source: 'none' }
  let categories = new Map()
  try {
    ;[index, categories] = await Promise.all([getPostIndex(), getCategories()])
  } catch {}
  const posts = index.rows

  const urls = PAGES.filter((p) => !p.feature || p.feature === 'posts' || isOn(p.feature)).map(
    (p) => `  <url>
    <loc>${escapeXml(SITE_URL + p.path)}</loc>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`
  )

  let newest = ''
  for (const post of posts) {
    const cat = categories.get(post.categoryId)
    const path = cat ? `/posts/${cat.slug}/${post.slug}` : `/posts/essay/${post.slug}`
    // 改过正文用修改时间，没改过用创建时间
    const lastmod = day(post.modifiedAt || post.createdAt)
    if (lastmod && lastmod > newest) newest = lastmod
    urls.push(`  <url>
    <loc>${escapeXml(SITE_URL + path)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`)
  }

  // 降级时不假装完整：索引读不到（source=api 只拿到 50 篇）就写明，
  // 抓取端和人都能在 XML 里看到，而不是悄悄少一半 URL。
  const note = index.complete
    ? ''
    : index.source === 'api'
      ? `\n  <!-- degraded: 文章索引不可用，只列出接口最近 ${posts.length} 篇，不是全量 -->`
      : '\n  <!-- degraded: 文章索引不可用，本次没有列出任何文章 -->'

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${note}
${urls.join('\n')}
</urlset>`

  const headers = {
    'content-type': 'application/xml; charset=utf-8',
    'cache-control': 'public, max-age=300',
  }
  if (newest) headers['last-modified'] = new Date(`${newest}T00:00:00Z`).toUTCString()

  return new Response(xml, { headers })
}
