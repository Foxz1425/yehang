import Link from 'next/link'
import { getOwner, getCategories } from '../lib/api'
import { getPostIndex, getPostBodies } from '../lib/post-index'
import { getTranslationTitles, langAttrs } from '../lib/ai-extras'
import { closingLine } from '../lib/markdown'
import { listExcerpt } from '../lib/excerpt'
import { formatDay, formatHour, readingMinutes } from '../lib/format'
import Reveal from '../components/reveal'
import Entries from '../components/entries'
import WritingLine from '../components/writing-line'
import CurtainField from '../components/curtain-field'
import HomeQuote from '../components/home-quote'
import { listBookQuotes, quoteTranslations } from '../lib/quote-db'
import { QUOTE_I18N } from '../lib/quote-i18n.mjs'
import { getSyncedPostQuotes, getBlockedPostQuotes, syncedLangs, blockedLangs } from '../lib/post-quote-db'
import { TEXT } from '../lib/lang-dict'
import { getSiteConfig } from '../lib/site-config'

// 后台改完要马上能看到，所以这些页面不预渲染、每次请求都取最新数据
export const dynamic = 'force-dynamic'

function hrefOf(post, categories) {
  const cat = categories.get(post.categoryId)
  return cat ? `/posts/${cat.slug}/${post.slug}` : `/posts/essay/${post.slug}`
}

export default async function Home() {
  let owner = { name: '', displayName: '', avatar: '', introduce: '' }
  let index = { rows: [], complete: false, source: 'none' }
  let categories = new Map()
  let bookQuotes = []

  try {
    ;[owner, index, categories, bookQuotes] = await Promise.all([
      getOwner(),
      getPostIndex(),
      getCategories(),
      listBookQuotes(12).catch(() => []),
    ])
  } catch {
    /* 后端不可用时首页仍然可读 */
  }

  // 首页只认索引里的元数据：总数、写作线、更早六篇都从这里来，
  // 不再用「接口前 50 篇」冒充全部（第二阶段收尾改）。
  const rows = index.rows
  const complete = index.complete
  const stats = {
    postCount: rows.length,
    charCount: rows.reduce((sum, post) => sum + (post.charCount || 0), 0),
  }

  // 正文只取「最近六篇」：前三篇要导语与读时长，六篇要收尾句做首页题记。
  // 以前是把 50 篇正文整包拉下来，其实只用得到这几篇。
  const recent = rows.slice(0, 6)
  let bodies = new Map()
  try {
    bodies = await getPostBodies(recent.map((post) => post.id))
  } catch {}
  const withText = (row) => {
    const body = bodies.get(row.id)
    return body ? { ...row, text: body.text || '' } : { ...row, text: '' }
  }

  // 译文分两段取：写作线用的标题（全部文章，只读 title 列）+
  // 最近三篇的译文正文（首页导语要按译文自己的开头取）。
  // 不再每次请求读全表译文正文。
  const allIds = rows.map((post) => post.id)
  let langTitles = {}
  try {
    const [titles, detail] = await Promise.all([
      getTranslationTitles(allIds),
      getTranslationTitles(rows.slice(0, 3).map((post) => post.id), { withText: true }),
    ])
    langTitles = { ...titles, ...detail }
  } catch {}

  // 首页分三层（v82）：最近三篇写全（日期 / 题目 / 导语 / 标签），
  // 再往前的收成一行一条（只留日期和题目），最后交给「全部 N 篇」。
  // 这样以后发文是往第一层挤、旧的往下沉，首页不会越滚越长。
  const FEATURED = 3
  const EARLIER = 6

  const postItem = (post) => {
    const attrs = langAttrs(langTitles[post.id])
    const text = String(post.text || '')
    return {
      id: post.id,
      title: post.title,
      titleAttrs: attrs.title,
      leadAttrs: attrs.lead,
      href: hrefOf(post, categories),
      lead: listExcerpt(post, 70),
      day: formatDay(post.createdAt),
      hour: formatHour(post.createdAt),
      minutes: text ? readingMinutes(text) : Math.max(1, Math.round((post.charCount || 0) / 400)),
      tags: post.tags || [],
    }
  }

  const items = rows.slice(0, FEATURED).map((row) => postItem(withText(row)))
  const earlierItems = rows.slice(FEATURED, FEATURED + EARLIER).map((row) => {
    const attrs = langAttrs(langTitles[row.id])
    return {
      id: row.id,
      title: row.title,
      titleAttrs: attrs.title,
      href: hrefOf(row, categories),
      day: formatDay(row.createdAt),
    }
  })

  const latest = rows[0]
  const latestAttrs = langAttrs(latest ? langTitles[latest.id] : null)

  // 每次打开换一条：服务端随机挑，前端不再按秒轮播（挑在 quoteItems 拼完之后）
  const FROM = { ja: '出典 ', ko: '출처 ', en: 'From ' }
  const byline = (author, source) =>
    [author || '', source ? `《${source.replace(/[《》]/g, '')}》` : ''].filter(Boolean).join(' ')
  const quoteItems = []

  // 首页题记也从正文收尾句里捡；译文优先用后台同步任务对齐过的那份（510），
  // 没有才退回「从译文末尾再捡一句」的旧做法。这一段只查库，不调用模型。
  const quoteCandidates = []
  for (const row of recent) {
    const body = withText(row)
    const line = closingLine(body.text)
    if (!line) continue
    quoteCandidates.push({ post: body, line })
  }

  let postQuoteMap = new Map()
  let postQuoteBlocked = new Map()
  try {
    ;[postQuoteMap, postQuoteBlocked] = await Promise.all([
      getSyncedPostQuotes(quoteCandidates.map((item) => ({ postId: item.post.id, zh: item.line }))),
      getBlockedPostQuotes(quoteCandidates.map((item) => ({ postId: item.post.id, zh: item.line }))),
    ])
  } catch {}

  for (const { post, line } of quoteCandidates) {
    const textLang = {}
    const byLang = {}
    // 表里完全没有这一行时才用旧手写对照；510 明确判过 unmatched/failed/missing 的语言
    // 不再用旧对照（可能是改稿前的译文），留给当前全文译文的收尾句兜底。
    const fallback = { ...(QUOTE_I18N[line] || {}) }
    for (const code of blockedLangs(postQuoteBlocked, post.id, line)) delete fallback[code]
    const synced = { ...fallback, ...(syncedLangs(postQuoteMap, post.id, line) || {}) }
    for (const code of ['ja', 'ko', 'en']) {
      const tr = langTitles[post.id]?.[code]
      const translated = synced[code] || (tr?.text ? closingLine(tr.text) : '')
      if (translated) textLang[code] = translated
      if (tr?.title) byLang[code] = `${FROM[code]}${tr.title}`
    }
    quoteItems.push({
      text: line,
      by: `出自 ${post.title}`,
      textLang,
      byLang,
      href: hrefOf(post, categories),
    })
  }

  // 书里的句子（v92）：来源是后台「页面 · 一言的句子」，译文先查词典、再查译文缓存。
  // 这里故意不许现翻（allowAi:false）：首页每次请求都要快，第一次的译文让 /says 去翻。
  const bookMissing = []
  for (const quote of bookQuotes) {
    const by = byline(quote.author, quote.source)
    if (!TEXT[quote.text]) bookMissing.push(quote.text)
    if (by && !TEXT[by]) bookMissing.push(by)
  }
  let bookExtra = {}
  if (bookMissing.length) {
    try {
      bookExtra = await quoteTranslations(bookMissing, { allowAi: false })
    } catch {}
  }

  for (const quote of bookQuotes) {
    const by = byline(quote.author, quote.source)
    const textLang = {}
    const byLang = {}
    const textTr = TEXT[quote.text] || bookExtra[quote.text]
    if (textTr) for (const code of ['ja', 'ko', 'en']) if (textTr[code]) textLang[code] = textTr[code]
    const byTr = TEXT[by] || bookExtra[by]
    if (byTr) for (const code of ['ja', 'ko', 'en']) if (byTr[code]) byLang[code] = `${FROM[code]}${byTr[code]}`
    quoteItems.push({ text: quote.text, by: `出自 ${by}`, textLang, byLang, href: '/says' })
  }

  // 拼完再挑：每次打开换一条（不再按秒轮播）
  const quoteStart = quoteItems.length ? Math.floor(Math.random() * quoteItems.length) : 0

  // 写作线要全部文章，但只需要「id / 日期 / 题目 / 标题译文」这一层轻索引；
  // 正文、导语、摘要都不进这条线。
  const timeline = rows.map((post) => ({
    id: post.id,
    title: post.title,
    href: hrefOf(post, categories),
    at: post.createdAt,
    titles: langTitles[post.id] || null,
  }))

  // 「一共 N 篇」只在索引完整时才说「一共」；降级时明说只读到多少，不把 50 当全部。
  let written = '还没有写。'
  if (!complete && !rows.length) written = '文字暂时读不到，稍后再来。'
  else if (!complete) {
    written = `最近 ${stats.postCount} 篇、${stats.charCount.toLocaleString('zh-CN')} 字（索引暂时不可用，总数未取全）。`
  } else if (stats.postCount) {
    written = `到目前一共 ${stats.postCount} 篇、${stats.charCount.toLocaleString('zh-CN')} 字。`
  }

  const allLabel = complete ? `全部 ${stats.postCount || ''} 篇` : '全部文稿'

  // 首页那两行大字与小字都来自 site.config.json；这里只负责把四语并排塞进 data-t-*
  const hero = getSiteConfig().home?.hero || {}
  const heroZh = Array.isArray(hero.lines?.zh) ? hero.lines.zh : ['夜里写下的，', '都留在这里。']
  const heroLine = (code, i) => (Array.isArray(hero.lines?.[code]) ? hero.lines[code][i] || '' : '')

  return (
    <>
      {/* 前半屏是一整片帘子：竖线上密下疏，等于「一个点在高处」的透视；
          帘子底下压着一行小字，再底下是顶格写满的标题。 */}
      <section className="hero">
        <div className="shell hero__meta">
          <p className="hero__lead">{hero.lead || ''}</p>
          {latest ? (
            <Link className="hero__now" href={hrefOf(latest, categories)}>
              <span>最近：</span>
              <span {...latestAttrs.title}>{latest.title}</span>
              <span className="hero__now-arrow" aria-hidden="true">
                →
              </span>
            </Link>
          ) : null}
        </div>

        <div className="hero__field">
          <CurtainField className="hero__canvas" />
        </div>

        <div className="shell">
          <h1 className="hero__statement">
            {heroZh.map((line, i) => (
              <span className="ln" key={line}>
                <span data-t-en={heroLine('en', i)} data-t-ja={heroLine('ja', i)} data-t-ko={heroLine('ko', i)}>
                  {line}
                </span>
              </span>
            ))}
          </h1>
        </div>
      </section>

      <section className="section" id="recent">
        <div className="shell">
          <Reveal className="section__head">
            <h2 className="section__title">最近写的</h2>
            <nav className="section__nav" aria-label="文稿导航">
              <Link className="section__more" href="/posts" prefetch={false}>
                {allLabel}
              </Link>
            </nav>
          </Reveal>

          <Entries items={items} />

          {earlierItems.length ? (
            <Reveal className="earlier">
              <p className="earlier__label">更早</p>
              <ul className="earlier__list">
                {earlierItems.map((item) => (
                  <li key={item.id}>
                    <Link className="earlier__item" href={item.href} data-post-id={item.id} prefetch={false}>
                      <span className="earlier__day">{item.day}</span>
                      <span className="earlier__title" {...(item.titleAttrs || {})}>
                        {item.title}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Reveal>
          ) : null}

          {timeline.length ? <WritingLine posts={timeline} /> : null}
        </div>
      </section>

      <section className="section" id="about">
        <div className="shell about">
          <Reveal className="about__text">
            {/* 左栏是「关于我」与写了多少，右栏是那句人话和出口（v83） */}
            <div className="about__head">
              <h2 className="about__title">关于我</h2>
              <p className="about__stat">{written}</p>
            </div>
            <div className="about__col">
              <p className="about__lead">{owner.introduce || '夜里写的，都放这儿。'}</p>
              <Link className="about__link" href="/about" prefetch={false}>
                多读两句
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="quote-band">
        <div className="shell quote">
          <Reveal className="quote__main">
            <HomeQuote items={quoteItems} start={quoteStart} />
          </Reveal>
        </div>
      </section>
    </>
  )
}
