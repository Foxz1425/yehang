import { loadPostsView } from '../../lib/post-list'
import { PAGE_SIZE } from '../../lib/post-index'
import PostsExplorer from '../../components/posts-explorer'
import PageHead from '../../components/page-head'
import Reveal from '../../components/reveal'

// 后台改完要马上能看到，所以这些页面不预渲染、每次请求都取最新数据
export const dynamic = 'force-dynamic'

export const metadata = {
  title: '文稿',
}

export default async function PostsPage({ searchParams }) {
  // 返回文稿页时把搜索/筛选/排序/页码带回来：这些选择写在地址栏里，
  // 浏览器退回来时服务端按同一串 query 先渲染一次，列表不会先闪回「全部」。
  const sp = (await searchParams) || {}
  const q = typeof sp.q === 'string' ? sp.q.slice(0, 100) : ''
  const tag = typeof sp.tag === 'string' ? sp.tag.slice(0, 40) : ''
  const sort = sp.sort === 'old' ? 'old' : 'new'
  const page = Number.parseInt(typeof sp.page === 'string' ? sp.page : '1', 10) || 1

  let view = {
    items: [],
    tags: [],
    total: 0,
    page: 1,
    pageCount: 1,
    pageSize: PAGE_SIZE,
    stats: { postCount: 0, charCount: 0, complete: false },
    degraded: true,
    source: 'none',
  }
  try {
    view = await loadPostsView({ q, tag, sort, page, pageSize: PAGE_SIZE, withRail: true })
  } catch {}

  return (
    <section className="archive">
      {/* 页头跟其它页同一片帘子；这一页还是内容优先，一屏内就进列表 */}
      <PageHead
        title="文稿"
        lead="写下的都在这里。新的在上；想找哪一篇，搜一个词。"
      />

      <div className="shell archive__body">
        {/* 侧栏：这一站的语言在这儿——一根竖轴，每次落笔一颗梅点。
            竖轴标的是全部文章的时间线（篇数多时均匀抽样），不随当前页/筛选变化。 */}
        <aside className="rail" aria-label="写过的夜">
          <p className="rail__label">写过的夜</p>
          <ol className="rail__marks">
            {(view.rail || []).map((item) => (
              <li key={item.key}>
                <span className="rail__time">{item.hour}</span>
                <span className="rail__day">{item.day}</span>
              </li>
            ))}
          </ol>
          <p className="rail__sum">
            {`${view.stats.postCount.toLocaleString('zh-CN')} 篇 · ${view.stats.charCount.toLocaleString('zh-CN')} 字`}
          </p>
          {view.degraded ? (
            <p className="rail__note" role="status">
              {view.stats.postCount
                ? `索引暂时不可用，只读到最近 ${view.stats.postCount} 篇。`
                : '文章索引暂时读不到，稍后再试。'}
            </p>
          ) : null}
        </aside>

        <div className="archive__main">
          <Reveal>
            <PostsExplorer
              items={view.items}
              tags={view.tags}
              total={view.total}
              allCount={view.stats.postCount}
              page={view.page}
              pageCount={view.pageCount}
              initialQuery={q}
              initialTag={tag}
              initialSort={sort}
              degraded={view.degraded}
            />
          </Reveal>
        </div>
      </div>
    </section>
  )
}
