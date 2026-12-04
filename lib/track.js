/**
 * 统计事件（第二阶段）。
 *
 * 只发自定义事件，页面浏览那一套仍然由 Umami 自己管（site-stats.js），
 * 别在这里再 track('pageview')，会双报。
 *
 * 什么时候什么都不发：
 *   - 没加载统计脚本（DNT / 站长在 /privacy 里关掉 / 自动化浏览器 / 脚本还没到）
 *   - 验收/测试站点用 ?stats_test=1 或 localhost 时，site-stats 会把事件落到测试站点；
 *     不在生产域名下也不会混进正式统计（统计脚本的加载判断在 site-stats.js 里）
 * 统计永远不该影响页面：这里所有路径都 try/catch，失败就是没发出去。
 *
 * 事件名是口径的一部分，改了要同步《夜航-访问统计》文档和 531 报表脚本：
 *   read-50 / read-90   正文滚动深度到 50% / 90% 的估算（每篇文章每次访问各一次）
 *                       —— 是滚动深度估算，不代表“读完”，报告里别写成完成率
 *   rss-click           点了 RSS（页头或页脚）
 *   share-open          点了「分享」，系统分享面板 / 复制动作开始
 *   share-done          系统分享操作返回成功，或链接确实复制进剪贴板
 *                       —— 不代表对方收到；送达网页无从知道
 *   memo-ok             留言在服务端落库成功
 *   like-ok             喜欢在服务端记成功
 *
 * 字段只用最小必要：不在事件里带邮箱、是否留邮箱、正文长度这类用户信息。
 */

const READY_EVENT = 'yehang:stats-ready'
const QUEUE_MAX = 24

let queue = []
let listening = false

function getTracker() {
  if (typeof window === 'undefined') return null
  const u = window.umami
  return u && typeof u.track === 'function' ? u : null
}

function flush() {
  const u = getTracker()
  if (!u) return
  const pending = queue
  queue = []
  for (const [name, data] of pending) {
    try {
      u.track(name, data)
    } catch {}
  }
}

function ensureListener() {
  if (listening || typeof window === 'undefined') return
  listening = true
  window.addEventListener(READY_EVENT, flush)
}

/** 统计这一页到底算不算数（跟 site-stats 的判断保持一致） */
export function statsAllowed() {
  if (typeof window === 'undefined') return false
  if (navigator.webdriver && !new URLSearchParams(window.location.search).has('stats_test')) return false
  const dnt = navigator.doNotTrack || window.doNotTrack
  if (dnt === '1' || dnt === 'yes') return false
  try {
    if (window.localStorage.getItem('umami.disabled') === '1') return false
  } catch {}
  return true
}

/**
 * 发一个事件。data 的值用字符串，Umami 里按字符串分组最稳。
 * 脚本还没加载完就先排队，加载完（site-stats 发 yehang:stats-ready）一次性补发。
 * 排队不要求“已经看到 script 标记”：组件 effect 的先后顺序不保证，
 * 早到几十毫秒的事件不能因此丢掉；上限 24 条，页面关掉就没了。
 */
export function track(name, data) {
  if (typeof window === 'undefined' || !name) return
  try {
    if (!statsAllowed()) return
    ensureListener()
    const u = getTracker()
    if (u) {
      u.track(name, data)
      return
    }
    if (queue.length < QUEUE_MAX) queue.push([name, data])
  } catch {
    /* 统计失败不影响页面 */
  }
}
