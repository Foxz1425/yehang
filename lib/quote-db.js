import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { getPool } from './db'
import { parseQuoteLines, bylineOf } from './book-quotes.mjs'

// 解析规则在 lib/book-quotes.mjs（页面、510 后台任务共用）；这里保留 re-export，
// 老的 import { bylineOf } from '../lib/quote-db' 继续可用。
export { parseQuoteLines, bylineOf }

/**
 * 一言里「书里的」那一半（v92）：从写死的接口口令改成后台能改。
 *
 * 为什么：以前要加一句名言，得拿口令 curl 一次（`POST /quotes`），站长自己改不了；
 * 而「内容型数据要放在后台能改」是这个工程的老规矩（友链、关于页都是这么办的）。
 * 现在句子放在 mx-core 的 pages 里（后台 → 页面 → 「一言的句子」，slug = says），
 * 一行一句，署名写在 —— 后面：
 *
 *     黑夜给了我黑色的眼睛，我却用它寻找光明。 —— 顾城《一代人》
 *     凡是过往，皆为序章。 —— 莎士比亚《暴风雨》
 *
 * 以 # 开头的行是写给自己的说明，不渲染。改完保存，刷新 /says 就有；删一行就撤掉那句。
 * 老表 yehang_quote 留着当兜底：这一页不存在（或空着）时还照旧读表，站点不会突然空掉。
 *
 * 译文：老八句在 lib/lang-dict.js 的 TEXT 里有手写对照；后台新加的句子没有，
 * 就现翻一次、存进 yehang_quote_i18n（按中文原文的哈希），以后读库不再调接口。
 * 翻译失败就保持中文（坑 71：宁可少翻，不能串行）。
 */

const PAGE_SLUG = 'says'

const ENDPOINT = 'https://api.deepseek.com/v1/chat/completions'
const MODEL = 'deepseek-flash'
const LANGS = ['ja', 'ko', 'en']
const KEY_FILES = ['/srv/mx/ai-key', '/root/ai-key.txt']
const RETRY_AFTER = 10 * 60 * 1000

/** 后台那一页里的句子；没有这一页或一行都没有时返回 null（交给调用方回退老表） */
async function listPageQuotes(limit) {
  try {
    const pool = await getPool()
    if (!pool) return null
    const { rows } = await pool.query('select text from pages where slug = $1 limit 1', [PAGE_SLUG])
    if (!rows.length) return null
    const items = parseQuoteLines(rows[0].text)
    return items.length ? items.slice(0, limit) : null
  } catch {
    return null
  }
}

/** 老表（一次性脚本 182 塞进去的那八条）；只在页面空着时兜底 */
async function listTableQuotes(limit) {
  try {
    const pool = await getPool()
    if (!pool) return []
    const { rows } = await pool.query(
      'select id, text, author, source from yehang_quote order by created_at desc limit $1',
      [limit]
    )
    return rows.map((r) => ({ text: r.text || '', author: r.author || '', source: r.source || '' }))
  } catch {
    return []
  }
}

/** 一言要用的句子：先读后台那一页，再退到老表 */
export async function listBookQuotes(limit = 60) {
  const n = Math.min(Math.max(limit, 1), 200)
  const fromPage = await listPageQuotes(n)
  if (fromPage) return fromPage
  return listTableQuotes(n)
}

/** 追加一句：有那一页就写进页面正文（跟后台手改是同一个来源），没有就退回老表 */
export async function addQuote({ text, author, source }) {
  const line = `${text.trim()} —— ${bylineOf(author, source)}`.trim()
  const pool = await getPool()
  if (!pool) throw new Error('数据库没连上')

  const { rowCount } = await pool.query(
    "update pages set text = rtrim(coalesce(text, '')) || $1 || chr(10), modified_at = now() where slug = $2",
    [`\n${line}`, PAGE_SLUG]
  )
  if (rowCount) return { ok: true, target: 'page', line }

  const now = await pool.query(
    'insert into yehang_quote (text, author, source) values ($1, $2, $3) returning id',
    [text.trim(), author || '', source || '']
  )
  return { ok: true, target: 'table', id: String(now.rows[0].id), line }
}

const hashOf = (s) => createHash('sha256').update(String(s)).digest('hex').slice(0, 16)

let cachedKey = null
let failedAt = 0

function apiKey() {
  if (cachedKey != null) return cachedKey
  let key = process.env.DEEPSEEK_API_KEY || ''
  if (!key) {
    for (const file of KEY_FILES) {
      try {
        const value = readFileSync(file, 'utf8').trim()
        if (value) {
          key = value
          break
        }
      } catch {}
    }
  }
  cachedKey = key
  return key
}

const cleanOne = (v) => {
  const out = {}
  for (const code of LANGS) {
    const s = typeof v?.[code] === 'string' ? v[code].trim() : ''
    if (s) out[code] = s
  }
  return Object.keys(out).length ? out : null
}

/** 一批中文句子 → { 原文: { ja, ko, en } }；失败的句子不给键，页面保持中文 */
export async function quoteTranslations(strings, { allowAi = true } = {}) {
  const uniq = [...new Set(strings.map((s) => String(s || '').trim()).filter(Boolean))]
  if (!uniq.length) return {}

  const byHash = new Map()
  for (const s of uniq) byHash.set(hashOf(s), s)

  const out = {}
  let pool = null
  try {
    pool = await getPool()
    if (pool) {
      const { rows } = await pool.query('select hash, zh, i18n from yehang_quote_i18n where hash = any($1)', [
        [...byHash.keys()],
      ])
      for (const row of rows) {
        const one = cleanOne(row.i18n)
        if (one) out[byHash.get(row.hash) || row.zh] = one
      }
    }
  } catch {}

  const need = uniq.filter((s) => !out[s])
  if (!need.length || !allowAi) return out

  const key = apiKey()
  if (!key) return out
  if (failedAt && Date.now() - failedAt < RETRY_AFTER) return out

  const payload = {}
  for (const s of need) payload[hashOf(s)] = s

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.3,
        max_tokens: 4000,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              '你在替一个中文文学博客的「一言」页翻译引文。输入是 JSON：键 → 中文原文。' +
              '原文有两种：一句引文，或者「作者 《书名》」这样的署名。' +
              '每条都译成日语（ja）、韩语（ko）、英语（en）：引文要像引文，不加解释、不加引号；' +
              '书名号按目标语言习惯（日语『』，韩语《》，英语用引号）；人名用该语言常见的译名。' +
              '只输出 JSON：{"键":{"ja":"…","ko":"…","en":"…"}}，不要写别的。',
          },
          { role: 'user', content: JSON.stringify(payload) },
        ],
      }),
      signal: AbortSignal.timeout(45000),
    })

    const json = await res.json().catch(() => null)
    const content = json?.choices?.[0]?.message?.content
    if (typeof content !== 'string' || !content.trim()) throw new Error('接口没给正文')

    const parsed = JSON.parse(content.replace(/^```(?:json)?\s*|\s*```$/g, ''))
    for (const [hash, zh] of Object.entries(payload)) {
      const one = cleanOne(parsed?.[hash])
      if (!one) continue
      out[zh] = one
      if (pool) {
        pool
          .query(
            `insert into yehang_quote_i18n (hash, zh, i18n) values ($1, $2, $3)
             on conflict (hash) do update set i18n = excluded.i18n, zh = excluded.zh, updated_at = now()`,
            [hash, zh, one]
          )
          .catch(() => {})
      }
    }
    return out
  } catch (error) {
    failedAt = Date.now()
    console.error('[quote-i18n] 没翻成：', error?.message || error)
    return out
  }
}
