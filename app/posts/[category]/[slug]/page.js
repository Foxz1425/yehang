import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPost, getCommentCount, getCategories } from '../../../../lib/api'
import { getPostIndex, neighbours } from '../../../../lib/post-index'
import { getAiExtras, getTranslationTitles } from '../../../../lib/ai-extras'
import { markdownToHtml, extractHeadings, takeLead } from '../../../../lib/markdown'
import { lexicalToHtml, extractHeadingsFromLexical, extractLeadFromLexical } from '../../../../lib/lexical'
import { listExcerpt } from '../../../../lib/excerpt'
import { formatDate, formatHour, formatDay, readingMinutes } from '../../../../lib/format'
import RevealBlocks from '../../../../components/reveal-blocks'
import ArticleSide from '../../../../components/article-side'
import Comments from '../../../../components/comments'
import ShareButton from '../../../../components/share-button'
import ChartField from '../../../../components/chart-field'
import ReadDepth from '../../../../components/read-depth'
import ImageViewer from '../../../../components/image-viewer'
import ExifPanel from '../../../../components/exif-panel'
import { loadOgManifest } from '../../../../lib/assets'
// 摘要块那行小字：服务端按语言各写一份（v96，跟译文同一条路子，不靠前端词典）
const AI_LABELS = { zh: '摘要 · AI', ja: '要約 · AI', ko: '요약 · AI', en: 'Summary · AI' }
// 后台改完要马上能看到，所以不预渲染、每次请求都取最新数据
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }) {
  const { category, slug } = await params
  const decoded = decodeURIComponent(slug)
  try {
    const post = await getPost(category, decoded)
    // 搜索/分享描述用「列表摘句」：作者在后台摘要里选过的原句优先；
    // 但这一句只负责站外和列表，不回写文章开头。
    const description = listExcerpt(post, 120) || String(post.text || '').slice(0, 120)
    // 这张卡由 211-og-render.py 生成；运行时读 /srv/mx/assets/og/manifest.json，
    // 新卡推送后立即生效；没有专属卡就退回站点通用卡。
    const card = loadOgManifest().posts?.[decoded]?.png || '/og/site.png'
    const url = `/posts/${category}/${decoded}`
    return {
      title: post.title,
      description,
      alternates: {
        canonical: url,
        types: { 'application/rss+xml': [{ url: '/feed.xml', title: 'RSS' }] },
      },
      openGraph: {
        type: 'article',
        title: post.title,
        description,
        url,
        publishedTime: post.created_at || undefined,
        images: [{ url: card, width: 1200, height: 630, type: 'image/png', alt: post.title }],
      },
      twitter: {
        card: 'summary_large_image',
        title: post.title,
        description,
        images: [{ url: card, width: 1200, height: 630, type: 'image/png', alt: post.title }],
      },
    }
  } catch {
    return { title: '文稿' }
  }
}

export default async function PostPage({ params }) {
  const { category, slug } = await params

  let post
  try {
    post = await getPost(category, decodeURIComponent(slug))
  } catch {
    notFound()
  }

  // 根据内容格式选择渲染路径
  let opening, body, html, headings

  if (post.content_format === 'lexical' && post.content) {
    // Lexical 格式
    opening = extractLeadFromLexical(post.content, 120)
    body = opening.rest
    html = lexicalToHtml(body)
    headings = extractHeadingsFromLexical(body)
  } else {
    // Markdown 格式（默认）
    opening = takeLead(post.text, 120)
    body = opening.rest
    html = markdownToHtml(body)
    headings = extractHeadings(body)
  }

  const deck = opening.lead
  const minutes = readingMinutes(post.text)
  const tags = post.tags || []
  const commentCount = await getCommentCount(post.id)
  const ai = await getAiExtras(post.id)
  // 译文：服务端全渲染出来，切语言只切显示（不重新取数）
  const translations = (ai?.translations || []).filter((t) => t.text)
  // 页头标题的译文交给前端的语言层（data-t-xx），切语言时连标题一起换
  // data-t-zh 是中文底稿：标签页标题换语言时也读它（v97），切回中文才还原得回来
  const titleAttrs = {
    'data-t-zh': post.title,
    ...Object.fromEntries(translations.map((t) => [`data-t-${t.lang}`, t.title || post.title])),
  }

  // 上一篇 / 下一篇：用文章索引算，不再把 50 篇正文全拉下来只为找邻居。
  // 第二阶段修的：原来 getPosts(50) 只能看到最新的 50 篇，
  // 第 51 篇往后的文章进去，「上一篇/下一篇」就都没有了。
  let prev = null
  let next = null
  try {
    const [index, categories] = await Promise.all([getPostIndex(), getCategories()])
    const { prev: newer, next: older } = neighbours(index.rows, post.id)
    // 只有两篇邻居要标题，别为它们读全部译文正文（第二阶段收尾改）
    const navTitles = await getTranslationTitles(
      [newer?.id, older?.id].filter(Boolean)
    )
    const hrefOf = (p) => {
      const cat = categories.get(String(p.categoryId))
      return cat ? `/posts/${cat.slug}/${p.slug}` : `/posts/essay/${p.slug}`
    }
    const navOf = (p) => {
      const attrs = {}
      for (const code of ['ja', 'ko', 'en']) {
        const t = navTitles[String(p.id)]?.[code]?.title
        if (t) attrs[`data-t-${code}`] = t
      }
      return { title: p.title, href: hrefOf(p), day: formatDay(p.createdAt), titleAttrs: attrs }
    }
    // 列表按新到旧：前一条更新，后一条更早
    if (older) next = navOf(older)
    if (newer) prev = navOf(newer)
  } catch {}

  return (
    <article className="post">
      {/* 阅读进度统计（第二阶段）：按看得见的那份正文量，50% / 90% 各记一次 */}
      <ReadDepth slug={post.slug} />
      <header className="band">
        {/* 跟内页页头同一片墨线海图（v58 统一）：标题和导语是岛，线到字前断开 */}
        <div className="phead__field" aria-hidden="true">
          <ChartField className="phead__canvas" avoid=".post__title, .post__deck" />
        </div>
        <div className="shell">
          <h1 className="post__title band__title" id="post-title" {...titleAttrs}>
            {post.title}
          </h1>
          {/* 日期紧跟标题（它属于这篇稿子的元信息），导语另起一段放它下面——
              原来是 标题 / 首句 / 日期 三层挤在一起，读起来像同一块（v54 改） */}
          <div className="post__meta">
            <time dateTime={formatDate(post.created_at)}>{formatDate(post.created_at)}</time>
            <span>{formatHour(post.created_at)}</span>
            <span>{`约 ${minutes} 分钟`}</span>
            <span>{`${commentCount} 条留言`}</span>
            {tags.length ? (
              <span className="tag">
                {tags.map((t) => (
                  <span key={t} className="tag__item">
                    {t}
                  </span>
                ))}
              </span>
            ) : null}
          </div>
          {deck ? (
            <p className="post__deck" id="post-deck">
              {deck}
            </p>
          ) : null}
        </div>
      </header>

      <div className="shell post__grid">
        <div className="post__main">
          {ai && (ai.summaries.length || ai.insights.length) ? (
            <aside
              className="ai-note"
              aria-label="机器整理"
              id="ai-note"
              // 没有中文摘要又没速读的时候先别露空框（v57 那个坑）；语言层挂载后会按当前语言再定
              hidden={!ai.summaries.some((s) => s.lang === 'zh') && !ai.insights.length}
            >
              {/* 摘要按语言各一份（v96）：中文那份默认显示，切日/韩/英由语言层换（components/site-lang.js） */}
              {ai.summaries.map((s) => (
                <div
                  key={s.lang}
                  className="ai-note__block"
                  data-ai-summary={s.lang}
                  lang={s.lang === 'zh' ? 'zh-CN' : s.lang}
                  hidden={s.lang !== 'zh'}
                >
                  <p className="ai-note__label">{AI_LABELS[s.lang] || AI_LABELS.zh}</p>
                  <p className="ai-note__text">{s.text}</p>
                </div>
              ))}

              {ai.insights.length ? (
                <details className="ai-note__more">
                  <summary>{`速读 · ${ai.insights.length} 条`}</summary>
                  <ul className="ai-note__list">
                    {ai.insights.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </aside>
          ) : null}

          <div className="post__body" data-lang-body="zh">
            <RevealBlocks html={html} />
          </div>

          {translations.map((t) => (
            <div
              key={t.lang}
              className="post__body post__lang"
              data-lang-body={t.lang}
              hidden
              lang={t.lang}
            >
              {/* 跟中文正文一样包一层 .prose，段距才对 */}
              <div className="prose" dangerouslySetInnerHTML={{ __html: markdownToHtml(t.text) }} />
            </div>
          ))}

          <footer className="post__foot">
            <Link href="/posts" prefetch={false}>← 全部文稿</Link>
            <ShareButton title={post.title} />
            <Link href="/" prefetch={false}>回首页</Link>
          </footer>

          {prev || next ? (
            <nav className="post__nav" aria-label="上一篇与下一篇">
              {prev ? (
                <Link className="post__nav-item" href={prev.href}>
                  <span className="post__nav-label">更新的一篇 · {prev.day}</span>
                  <span className="post__nav-title" {...prev.titleAttrs}>
                    {prev.title}
                  </span>
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link className="post__nav-item post__nav-item--next" href={next.href}>
                  <span className="post__nav-label">更早的一篇 · {next.day}</span>
                  <span className="post__nav-title" {...next.titleAttrs}>
                    {next.title}
                  </span>
                </Link>
              ) : null}
            </nav>
          ) : null}

          <Comments refId={post.id} count={commentCount} />
        </div>

        <ArticleSide headings={headings} />
      </div>

      <ImageViewer />
      <ExifPanel />
    </article>
  )
}
