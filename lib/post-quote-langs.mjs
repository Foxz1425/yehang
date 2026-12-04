// 原创摘句译文的纯查表函数（不碰数据库，方便页面与隔离测试共用）
import { quoteFingerprint } from './post-quotes.mjs'

/** 从 Map("postId:zhHash" → {ja,ko,en}) 里取一句的译文；没有就返回 null */
export function syncedLangs(map, postId, zh) {
  if (!map || !map.size || !postId || !zh) return null
  return map.get(`${String(postId)}:${quoteFingerprint(zh)}`) || null
}

/** 某一句的哪些语言被明确标为「不可用」（unmatched/failed/missing/removed） */
export function blockedLangs(map, postId, zh) {
  if (!map || !map.size || !postId || !zh) return []
  const set = map.get(`${String(postId)}:${quoteFingerprint(zh)}`)
  return set ? [...set] : []
}
