import { getCategories } from '../../lib/api'
import { getPostIndex, getPostBodies } from '../../lib/post-index'
import { plainSummary } from '../../lib/markdown'
import { listExcerpt } from '../../lib/excerpt'
import { siteDescription, siteName, siteUrl } from '../../lib/site-config'

export const dynamic = 'force-dynamic'

const SITE_URL = siteUrl()
const FEED_SIZE = 30

function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export async function GET() {
  const site = { title: siteName('zh'), description: siteDescription('zh') }
  let index = { rows: [], complete: false, source: 'none' }
  let categories = new Map()
  try {
    ;[index, categories] = await Promise.all([getPostIndex(), getCategories()])
  } catch {}

  // RSS 只发最近 30 篇（这是 feed 的惯例，也是阅读器该拿的一小段），
  // 但这 30 篇从全量索引里取，不再受接口 50 条上限和「每次多读 30 篇正文」的影响。
  const latest = index.rows.slice(0, FEED_SIZE)
  let bodies = new Map()
  try {
    bodies = await getPostBodies(latest.map((post) => post.id))
  } catch {}
  const items = latest
    .map((row) => {
      const post = bodies.get(row.id) || row
      const cat = categories.get(post.categoryId)
      const link = cat ? `${SITE_URL}/posts/${cat.slug}/${post.slug}` : `${SITE_URL}/posts/essay/${post.slug}`
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid>${escapeXml(link)}</guid>
      <pubDate>${new Date(post.createdAt || Date.now()).toUTCString()}</pubDate>
      <description>${escapeXml(listExcerpt(post, 120) || plainSummary(post.text, 120))}</description>
    </item>`
    })
    .join('\n')

  // 降级时在 XML 里写清楚，不把「只拿到 50 篇」当成完整 feed
  const note = index.complete
    ? ''
    : index.source === 'api'
      ? `\n  <!-- degraded: 文章索引不可用，本次只列出接口最近 ${latest.length} 篇 -->`
      : '\n  <!-- degraded: 文章索引不可用，本次没有列出文章 -->'

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(site.title)}</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>${escapeXml(site.description)}</description>
    <language>zh-cn</language>${note}
${items}
  </channel>
</rss>`

  return new Response(xml, {
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=300',
    },
  })
}
