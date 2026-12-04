import { readFileSync } from 'node:fs'

/**
 * 留言的译文（v50）。
 *
 * 留言是别人写的，语言层换不了字——只能真翻一次，存进 yehang_memo.i18n（jsonb），
 * 以后读库就有，不再调接口。接口失败就保持原样（中文兜底），不挡页面。
 */

const ENDPOINT = 'https://api.deepseek.com/v1/chat/completions'
const MODEL = 'deepseek-flash'
export const MEMO_LANGS = ['ja', 'ko', 'en']

const KEY_FILES = ['/srv/mx/ai-key', '/root/ai-key.txt']
const RETRY_AFTER = 10 * 60 * 1000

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

export function needsTranslation(i18n) {
  if (!i18n || typeof i18n !== 'object') return true
  return MEMO_LANGS.some((lang) => typeof i18n[lang] !== 'string' || !i18n[lang].trim())
}

/** rows: [{ id, text }] → { [id]: { ja, ko, en } }；失败返回 {}，十分钟内不再试 */
export async function translateMemos(rows) {
  if (!rows.length) return {}
  const key = apiKey()
  if (!key) return {}
  if (failedAt && Date.now() - failedAt < RETRY_AFTER) return {}

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.3,
        max_tokens: 3000,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              '你是翻译。把用户给的每条中文留言翻成日语(ja)、韩语(ko)、英语(en)。' +
              '保留口语、称呼和原来的语气，别加解释、别加敬语套话。' +
              '只输出 JSON：{"<id>": {"ja": "…", "ko": "…", "en": "…"}}',
          },
          {
            role: 'user',
            content: JSON.stringify(rows.map((row) => ({ id: String(row.id), text: row.text }))),
          },
        ],
      }),
      signal: AbortSignal.timeout(25000),
    })
    if (!res.ok) throw new Error(`http=${res.status}`)
    const json = await res.json()
    const raw = json?.choices?.[0]?.message?.content || ''
    const parsed = JSON.parse(raw)

    const out = {}
    for (const [id, value] of Object.entries(parsed)) {
      const one = {}
      for (const lang of MEMO_LANGS) {
        const text = value?.[lang]
        if (typeof text === 'string' && text.trim()) one[lang] = text.trim()
      }
      if (MEMO_LANGS.every((lang) => one[lang])) out[id] = one
    }
    if (!Object.keys(out).length) throw new Error('没有可用译文')

    failedAt = 0
    return out
  } catch (error) {
    failedAt = Date.now()
    console.warn('[memo-i18n] 翻译失败：', error?.message || error)
    return {}
  }
}
