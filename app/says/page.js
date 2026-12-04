import PageHead from '../../components/page-head'
import { notFound } from 'next/navigation'
import { isOn } from '../../lib/site-config'
import SaysRotator from '../../components/says-rotator'
import Reveal from '../../components/reveal'
import { getPostIndex, getPostBodies } from '../../lib/post-index'
import { listBookQuotes, quoteTranslations, bylineOf } from '../../lib/quote-db'
import { formatDay, dayIn } from '../../lib/format'
import { TEXT } from '../../lib/lang-dict'
import { QUOTE_I18N } from '../../lib/quote-i18n.mjs'
import { tailQuotes } from '../../lib/post-quotes.mjs'
import { getSyncedPostQuotes, getBlockedPostQuotes, syncedLangs, blockedLangs } from '../../lib/post-quote-db'
import { getTranslationTitles } from '../../lib/ai-extras'

export const dynamic = 'force-dynamic'

export const metadata = { title: '一言' }

// 「书里的」每次打开抽一批（v93）：句子还是后台那一页里的，一行一句，你加多少都不动代码。
// 池子还没超过这一批时全出（等于没抽，页面照旧）；超过才开始轮换——不然少了一句，
// 看着像丢了。抽中哪几句，译文就只翻哪几句。
const BOOK_BATCH = 8

/** 洗一遍（Fisher–Yates），取前 n 条；池子不够就原样给 */
function draw(list, n) {
  if (list.length <= n) return list
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out.slice(0, n)
}

/** 一句的三种译文 → data-t-xx（页面上的语言层照着换） */
const langAttrsOf = (langs) => {
  if (!langs) return {}
  const out = {}
  for (const code of ['ja', 'ko', 'en']) if (langs[code]) out[`data-t-${code}`] = langs[code]
  return out
}

// 自己写下的那一半：抽取规则在 lib/post-quotes.mjs（页面与后台同步任务共用一份）。
// 每篇捡最后两句，总共不超过八句——这是附注，不是第二个列表。

export default async function SaysPage() {
  if (!isOn('says')) notFound()
  // 这里只需要「近处几篇的收尾句」，不需要首页那套全量索引统计；
  // 索引只用来按顺序取文章，正文按需分批取（凑够八句就停），
  // 不再一次把 50 篇正文和全量译文正文都读进来。
  let index = { rows: [], complete: false }
  let books = []
  try {
    ;[index, books] = await Promise.all([getPostIndex(), listBookQuotes(200).catch(() => [])])
  } catch {}

  // 「书里的」：句子在后台「页面 · 一言的句子」里（v92，一行一句，署名写在 —— 后面）。
  // 池子超过一批就每次打开抽一批（v93）；译文先查词典里手写的，词典里没有的（后台新加的）
  // 读译文缓存，取不到就现翻一次存起来——只翻抽中的那几句，不拖整池。
  const bookRaw = books
    .map((q) => ({ text: String(q.text || '').trim(), by: bylineOf(q.author, q.source) }))
    .filter((q) => q.text)

  const bookTotal = bookRaw.length
  const drawn = draw(bookRaw, BOOK_BATCH)

  const missing = []
  for (const item of drawn) {
    if (!TEXT[item.text]) missing.push(item.text)
    if (item.by && !TEXT[item.by]) missing.push(item.by)
  }
  let extraLang = {}
  if (missing.length) {
    try {
      extraLang = await quoteTranslations(missing, { allowAi: false })
    } catch {}
  }
  const langsOf = (text) => TEXT[text] || extraLang[text] || null

  const seen = new Set()
  const fromBooks = []
  for (const q of drawn) {
    if (seen.has(q.text)) continue
    seen.add(q.text)
    fromBooks.push({
      key: `b-${fromBooks.length}`,
      text: q.text,
      by: q.by,
      foreign: false,
      textAttrs: langAttrsOf(langsOf(q.text)),
      byAttrs: langAttrsOf(langsOf(q.by)),
      textLang: langsOf(q.text) || {},
      byLang: langsOf(q.by) || {},
    })
  }

  // 先把「收尾两句」收齐（最多八句、同一句不重复），再一次性取已同步的译文——
  // 前台只查库，不调用模型（v510：后台定时任务负责对齐，页面刷新多少次都不会多花一次 AI）。
  // 文章按索引顺序（新的在前）分批看；凑够八句就停，所以篇数再多也只读前几批正文。
  const ownCandidates = []
  const seenOwn = new Set()
  const rows = index.rows
  const CHUNK = 20
  for (let start = 0; start < rows.length && ownCandidates.length < 8; start += CHUNK) {
    const slice = rows.slice(start, start + CHUNK)
    let bodies = new Map()
    try {
      bodies = await getPostBodies(slice.map((row) => row.id))
    } catch {}
    for (const row of slice) {
      if (ownCandidates.length >= 8) break
      const post = bodies.get(row.id) || row
      const ownLines = tailQuotes(post.text).slice(-2)
      if (!ownLines.length) continue
      ownLines.forEach((text) => {
        if (ownCandidates.length >= 8 || seenOwn.has(text)) return
        seenOwn.add(text)
        ownCandidates.push({ post, text })
      })
    }
  }

  // 标题译文只取这些候选文章的（不再读全表译文正文）
  let langTitles = {}
  try {
    langTitles = await getTranslationTitles([...new Set(ownCandidates.map((item) => item.post.id))])
  } catch {}

  let postQuoteMap = new Map()
  let postQuoteBlocked = new Map()
  try {
    ;[postQuoteMap, postQuoteBlocked] = await Promise.all([
      getSyncedPostQuotes(ownCandidates.map((item) => ({ postId: item.post.id, zh: item.text }))),
      getBlockedPostQuotes(ownCandidates.map((item) => ({ postId: item.post.id, zh: item.text }))),
    ])
  } catch {}

  const fromPosts = ownCandidates.map(({ post, text }, index) => {
    // 每条的标题译文在需要时从候选标题表里取（只读 title 列）
    const titleLang = {}
    for (const code of ['ja', 'ko', 'en']) {
      const t = langTitles[post.id]?.[code]?.title
      if (t) titleLang[code] = t
    }
    const by = `${post.title}，${formatDay(post.createdAt)}`
    // 译文优先用后台同步任务从全文译文里定位并校验过的那份；只有在表里完全没有这一行
    // （510 还没跑到这篇）时才退回旧的手写对照；510 明确判过 unmatched/failed/missing 的
    // 语言不再用旧对照——那可能是改稿前的译文。都没有就留中文（坑 71）。
    const fallback = { ...(QUOTE_I18N[text] || {}) }
    for (const code of blockedLangs(postQuoteBlocked, post.id, text)) delete fallback[code]
    const tr = { ...fallback, ...(syncedLangs(postQuoteMap, post.id, text) || {}) }
    const textAttrs = {}
    const byAttrs = {}
    const textLang = {}
    const byLang = {}
    for (const code of ['ja', 'ko', 'en']) {
      if (tr[code]) {
        textAttrs[`data-t-${code}`] = tr[code]
        textLang[code] = tr[code]
      }
      if (titleLang[code]) {
        const sep = code === 'ja' ? '、' : code === 'zh' ? '，' : ', '
        const byTr = `${titleLang[code]}${sep}${dayIn(post.createdAt, code)}`
        byAttrs[`data-t-${code}`] = byTr
        byLang[code] = byTr
      }
    }
    return { key: `o-${index}`, text, by, textAttrs, byAttrs, textLang, byLang }
  })

  const rotator = [...fromBooks, ...fromPosts]

  return (
    <>
      <PageHead title="一言" lead="书里捡的句子放在前面；稿子里捡的几句，缀在后面。" />

      <section className="section says-page">
        <div className="shell">
          {rotator.length ? (
            <Reveal>
              <SaysRotator items={rotator} />
            </Reveal>
          ) : null}

          {fromBooks.length ? (
            <section className="say-group">
              <Reveal className="say-group__head">
                <h2 className="say-group__title">书里的</h2>
                {bookTotal > fromBooks.length ? <span className="say-group__note">每次打开换一批。</span> : null}
              </Reveal>
              <ul className="says says--book">
                {fromBooks.map((item, i) => (
                  <Reveal as="li" className="say" key={item.key} delay={Math.min(i, 8) * 0.05} dataForeign={item.foreign}>
                    <p className="say__text" {...(item.textAttrs || {})}>
                      {item.text}
                    </p>
                    {item.by ? (
                      <p className="say__by" {...(item.byAttrs || {})}>
                        —— {item.by}
                      </p>
                    ) : null}
                  </Reveal>
                ))}
              </ul>
            </section>
          ) : null}

          {fromPosts.length ? (
            <section className="say-group say-group--tail">
              <Reveal className="say-group__head">
                <h2 className="say-group__title say-group__title--quiet">稿子里捡的几句</h2>
                <span className="say-group__note">从每篇的收尾里捡的</span>
              </Reveal>
              <ul className="tail-says">
                {fromPosts.map((item, i) => (
                  <Reveal as="li" className="tail-say" key={item.key} delay={Math.min(i, 8) * 0.04}>
                    <span className="tail-say__text" {...(item.textAttrs || {})}>
                      {item.text}
                    </span>
                    <span className="tail-say__by" {...(item.byAttrs || {})}>
                      {item.by}
                    </span>
                  </Reveal>
                ))}
              </ul>
            </section>
          ) : null}

          {!rotator.length ? <p className="empty">还没有句子。</p> : null}
        </div>
      </section>
    </>
  )
}
