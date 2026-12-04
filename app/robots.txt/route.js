// 给抓取端的一份说明（v97）：站点是给人和 RSS 读的，后台与接口不该被爬。
// 用 route 而不是 public/robots.txt：Sitemap 那行要跟着域名走，别写死两份。
import { siteUrl } from '../../lib/site-config'

export const dynamic = 'force-dynamic'

const SITE_URL = siteUrl()

export async function GET() {
  const body = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /proxy/
Disallow: /api/
Disallow: /render/
Disallow: /objects/
Disallow: /stats/

Sitemap: ${SITE_URL}/sitemap.xml
`
  return new Response(body, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  })
}
