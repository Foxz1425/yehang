// 一言「书里的」句子解析（页面与后台 510 共用一份）
//
// 一行一句，署名写在 —— 后面；书名用《》，可以没有。
// # 开头的行是说明，不渲染；空行跳过。
// 这个模块不碰数据库、不调模型，只做纯解析，方便服务器上的 .cjs 任务直接 import。

/** 「一行一句」→ [{ text, author, source }] */
export function parseQuoteLines(text) {
  const out = []
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue

    // 署名写在 —— 后面（前后要有空格，句中的破折号才不会被当成署名）
    const m = line.match(/^(.*?)\s+——\s+(.+)$/)
    let body = line
    let sign = ''
    if (m) {
      body = m[1].trim()
      sign = m[2].trim()
    }
    if (!body) continue

    // 署名形如「顾城 《一代人》」，书名号可有可无
    let author = sign
    let source = ''
    const s = sign.match(/^(.*?)\s*《(.+?)》\s*$/)
    if (s) {
      author = s[1].trim()
      source = s[2].trim()
    }
    out.push({ text: body, author, source })
  }
  return out
}

/** 署名按页面上的写法拼：「顾城 《一代人》」，跟 lang-dict 里的键对得上 */
export function bylineOf(author, source) {
  const book = source ? `《${String(source).replace(/[《》]/g, '')}》` : ''
  return [author || '', book].filter(Boolean).join(' ')
}
