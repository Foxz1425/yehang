/**
 * 名言那一半的自动更新：从一言库（hitokoto）拉几条，内存里缓存十分钟。
 * 服务端跑，超时 2.5 秒；拉不到就返回空数组——页面照常显示手写进表里的那几条。
 * 只取 d（文学）i（诗词）k（哲学）三类，带出不熟悉的段子。
 *
 * ⚠️ v90 起停用（用户拍板）：外部随机句子里总有字体子集外的字，会回落到系统宋体，
 * 跟旁边的字不是一张脸（抽查 24 条，22 条中招）。/says 现在只放表里手挑的 +
 * 稿子里捡的句子。想恢复：在 app/says/page.js 里 import 回来、加进 Promise.all 与 addBooks。
 */

let cache = { at: 0, list: [] }
const TTL = 10 * 60 * 1000

async function one() {
  try {
    const res = await fetch('https://v1.hitokoto.cn/?c=d&c=i&c=k&encode=json', {
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
      headers: { accept: 'application/json' },
    })
    if (!res.ok) return null
    const json = await res.json()
    const text = String(json?.hitokoto || '').trim()
    if (!text) return null
    return {
      text,
      author: String(json?.from_who || '').trim(),
      source: String(json?.from || '').trim(),
    }
  } catch {
    return null
  }
}

export async function getFreshQuotes(count = 6) {
  const now = Date.now()
  if (cache.list.length && now - cache.at < TTL) return cache.list

  const rows = await Promise.all(Array.from({ length: count }, () => one()))
  const seen = new Set()
  const list = []
  for (const row of rows) {
    if (!row || seen.has(row.text)) continue
    seen.add(row.text)
    list.push(row)
  }
  if (list.length) cache = { at: now, list }
  return list
}
