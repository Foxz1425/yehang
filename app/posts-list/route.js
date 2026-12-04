import { NextResponse } from 'next/server'
import { loadPostsView } from '../../lib/post-list'

export const dynamic = 'force-dynamic'

/**
 * 文稿页的「下一页 / 搜索 / 标签」数据。
 *
 * 只读、无缓存：后台一改，前台刷新就该变。
 * 每次最多回 20 条（不含正文），译文也只取这 20 条要显示的标题/导语；
 * 不把全部译文正文读进内存，也不把 50 篇正文整包发给浏览器。
 */
export async function GET(request) {
  const url = new URL(request.url)
  const q = (url.searchParams.get('q') || '').slice(0, 100)
  const tag = (url.searchParams.get('tag') || '').slice(0, 40)
  const sort = url.searchParams.get('sort') === 'old' ? 'old' : 'new'
  const page = Number.parseInt(url.searchParams.get('page') || '1', 10) || 1

  try {
    const view = await loadPostsView({ q, tag, sort, page })
    return NextResponse.json(
      {
        items: view.items,
        tags: view.tags,
        total: view.total,
        page: view.page,
        pageCount: view.pageCount,
        pageSize: view.pageSize,
        degraded: view.degraded,
      },
      { headers: { 'cache-control': 'no-store' } }
    )
  } catch {
    return NextResponse.json(
      { items: [], tags: [], total: 0, page: 1, pageCount: 1, degraded: true },
      { status: 200, headers: { 'cache-control': 'no-store' } }
    )
  }
}
