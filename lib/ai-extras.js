import { getPool } from './db'
import { textLead } from './excerpt'

/**
 * 直接读 mx-core 的 AI 表（ai_summaries / ai_insights / ai_translations）。
 *
 * 为什么这么干：mx-core v16 的 AI 摘要只在后台用，公开 API 不带这些字段。
 * 与其去改打包过的 chunks（升级会覆盖），不如让前端的服务端组件直接连同一个库，
 * 只读、只取自己需要的那几列（连接池在 lib/db.js）。
 */

/**
 * 译文标题（按需取数）。**不要再用它一次读全部译文正文。**
 *
 * 第二阶段收尾改：
 *   原来这个函数没有参数，一次 `select title, text from ai_translations` 把全表
 *   正文都读进内存——1000 篇时每次请求 12.86MB 逻辑字节，首页/文稿/文章/一言
 *   每个请求都要跑一次。大多数地方只要标题（列表切语言、写作线悬停）。
 *
 * 用法：
 *   getTranslationTitles(ids)                 只取这些文章的标题（不读 text）
 *   getTranslationTitles(ids, { withText: true })  只给「当前要显示导语的那几篇」取全文
 *   getTranslationTitles()                    不带 ids 时只取全部「文章」的标题（仍不读正文）
 *
 * 返回：{ 文章id: { ja: { title, text }, ko: …, en: … } }
 *   - 同一语种只留最新一条（mx-core 存 ja-JP / ko-KR / en-US，手写的可能是 ja / ko / en）
 *   - 不读 text 时 text 恒为 ''，调用方别拿它算导语。
 */
export async function getTranslationTitles(ids = null, { withText = false } = {}) {
  const list = Array.isArray(ids)
    ? [...new Set(ids.map((id) => String(id)).filter(Boolean))]
    : null

  if (list && !list.length) return {}

  try {
    const pool = await getPool()
    if (!pool) return {}
    // 不取正文时显式只 select title：PostgreSQL 不会去碰 text 的大字段（TOAST），
    // 1000 篇时读回的量从 12.86MB 降到 225KB 上下。
    const columns = withText ? 'ref_id, lang, title, text' : "ref_id, lang, title, ''::text as text"
    const { rows } = list
      ? await pool.query(
          `select ${columns} from ai_translations
            where ref_type = 'post' and ref_id = any($1)
            order by created_at desc`,
          [list]
        )
      : await pool.query(
          `select ${columns} from ai_translations
            where ref_type = 'post'
            order by created_at desc`
        )
    const map = {}
    for (const r of rows) {
      const base = String(r.lang || '').toLowerCase().split('-')[0]
      if (!base) continue
      if (!map[r.ref_id]) map[r.ref_id] = {}
      if (!map[r.ref_id][base]) map[r.ref_id][base] = { title: r.title || '', text: r.text || '' }
    }
    return map
  } catch {
    return {}
  }
}

/** 把一篇的译文变成 data-t-xx：标题一套、导语一套。
 *  导语按译文自己的开头取；《立秋》的日/韩/英译文第一段也只是标题回声，
 *  跳过它，取同篇下一段的第一句——不是按中文句号序号去配。 */
export function langAttrs(entry) {
  const title = {}
  const lead = {}
  for (const code of ['ja', 'ko', 'en']) {
    const e = entry?.[code]
    if (!e) continue
    if (e.title) title[`data-t-${code}`] = e.title
    const text = String(e.text || '').trim()
    if (!text) continue
    const first = textLead(text, e.title || '', 80)
    if (first) lead[`data-t-${code}`] = first
  }
  return { title, lead }
}

export async function getAiExtras(refId) {
  if (!refId) return null
  try {
    const pool = await getPool()
    if (!pool) return null
    const [sum, ins, tra] = await Promise.all([
      // 四语摘要在同一张表：中文那条 is_translation=false，日/韩/英各是一条 translation（v96）
      pool.query(
        'select lang, summary from ai_summaries where ref_id = $1 order by created_at desc',
        [String(refId)]
      ),
      pool.query(
        'select lang, content from ai_insights where ref_id = $1 and is_translation = false order by created_at desc limit 1',
        [String(refId)]
      ),
      pool.query(
        'select lang, title, text from ai_translations where ref_id = $1 order by created_at desc limit 8',
        [String(refId)]
      ),
    ])
    // 同一语种只留最新一条（core 存 ja-JP / ko-KR / en-US，手写的可能是 ja / ko / en），
    // 排成 中 → 日 → 韩 → 英；中文没有就整块不出现（散文本来也没有摘要）
    const sumOrder = ['zh', 'ja', 'ko', 'en']
    const sumSeen = new Map()
    for (const r of sum.rows) {
      const base = String(r.lang || '').toLowerCase().split('-')[0] || 'zh'
      if (!r.summary) continue
      if (!sumSeen.has(base)) sumSeen.set(base, r.summary)
    }
    const summaries = [...sumSeen.entries()]
      .map(([lang, text]) => ({ lang, text }))
      .sort((a, b) => {
        const ia = sumOrder.indexOf(a.lang)
        const ib = sumOrder.indexOf(b.lang)
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
      })
    const summary = sumSeen.get('zh') || ''
    const insights = (ins.rows[0]?.content || '')
      .split('\n')
      .map((l) => l.replace(/^[\s•\-*]+/, '').trim())
      .filter(Boolean)
      .slice(0, 6)
    // 同一个语种只留最新一条：mx-core 存的是 ja-JP / ko-KR / en-US，自己手写的可能是 ja / ko / en，
    // 统一按语言基码去重；顺序固定成 日 → 韩 → 英，别的语言跟在后头
    const order = ['ja', 'ko', 'en']
    const seen = new Set()
    const translations = tra.rows
      .map((r) => ({ ...r, base: String(r.lang || '').toLowerCase().split('-')[0] }))
      .filter((r) => r.text && r.base && !seen.has(r.base) && seen.add(r.base))
      .sort((a, b) => {
        const ia = order.indexOf(a.base)
        const ib = order.indexOf(b.base)
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
      })
      .map((r) => ({ lang: r.base, title: r.title, text: r.text }))
    if (!summaries.length && !insights.length && !translations.length) return null
    return { summary, summaries, insights, translations }
  } catch {
    return null
  }
}
