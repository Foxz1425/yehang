const dateFmt = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const dayFmt = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  month: 'long',
  day: 'numeric',
})

const hourFmt = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

const stampFmt = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return dateFmt.format(d)
}

/** 「11 月 3 日」 */
export function formatDay(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return dayFmt.format(d)
}

/** 「23:30」——这个站文章真正的记号 */
export function formatHour(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return hourFmt.format(d)
}

/** 「11/04 21:10」——留言那种连日期带钟点的写法 */
export function formatStamp(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return stampFmt.format(d)
}

export function readingMinutes(text) {
  const chars = String(text || '').replace(/\s+/g, '').length
  return Math.max(1, Math.round(chars / 400))
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const mdFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', month: 'numeric', day: 'numeric' })

/** 同一天，按语言写：10月31日 / Oct 31 / 10월 31일（v76，一言的署名日期用） */
export function dayIn(value, lang = 'zh') {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const parts = mdFmt.formatToParts(d)
  const m = Number(parts.find((p) => p.type === 'month')?.value)
  const day = Number(parts.find((p) => p.type === 'day')?.value)
  if (!m || !day) return ''
  if (lang === 'en') return `${MONTHS_EN[m - 1]} ${day}`
  if (lang === 'ko') return `${m}월 ${day}일`
  return `${m}月${day}日`
}
