import { getPool } from './db'

/**
 * 从 mx-core 的 pages 表读一页（v52）。
 * 关于页那种「想自己改文字」的地方就用它：后台 → 页面 里改，前台直接读。
 */
export async function getPage(slug) {
  try {
    const pool = await getPool()
    if (!pool) return null
    const { rows } = await pool.query('select id, title, text from pages where slug = $1 limit 1', [slug])
    if (!rows.length) return null
    return { id: String(rows[0].id || ''), title: rows[0].title || '', text: rows[0].text || '' }
  } catch {
    return null
  }
}

/**
 * 一页的译文（v76）：存在 ai_translations 里，ref_type = 'page'、ref_id = 页面 id。
 * 没译文就返回空对象，页面回落到中文原文。
 */
export async function getPageTranslations(pageId) {
  if (!pageId) return {}
  try {
    const pool = await getPool()
    if (!pool) return {}
    const { rows } = await pool.query(
      "select lang, text from ai_translations where ref_id = $1 and ref_type = 'page' and coalesce(text, '') <> '' order by created_at desc",
      [String(pageId)]
    )
    const out = {}
    for (const r of rows) {
      const base = String(r.lang || '').toLowerCase().split('-')[0]
      if (base && !out[base]) out[base] = r.text
    }
    return out
  } catch {
    return {}
  }
}
