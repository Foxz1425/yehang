import { formatDay, dayIn } from '../lib/format'
import WritingLineLive from './wline-live'

const dayKeyFmt = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

function dayKey(value) {
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '' : dayKeyFmt.format(d)
}

function dayStart(key) {
  return new Date(`${key}T00:00:00+08:00`)
}

function nextMonth(ym) {
  const [y, m] = ym.split('-').map(Number)
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`
}

/**
 * 写作线：从第一篇到今天的日期轴。
 *
 * 轴是尺子，月份是刻度，每篇一颗梅点；同一天写的几篇上下错开、共用一根短茎。
 * 默认只标首尾两篇的日期——中间节点的日期不常驻，停在 / 聚焦 / 点按节点时，
 * 轴下方那块固定的纯文字区才显示「日期 · 篇名」，由 wline-live 填。
 * 不画卡片、不描边、不弹气泡；没有交互时，下边那块只是安静的一行高度。
 */
export default function WritingLine({ posts = [] }) {
  const rows = posts
    .map((post) => ({ ...post, key: dayKey(post.at) }))
    .filter((post) => post.key)
    .sort((a, b) => a.key.localeCompare(b.key) || String(a.at).localeCompare(String(b.at)))

  if (!rows.length) return null

  const firstKey = rows[0].key
  const lastKey = rows[rows.length - 1].key
  const today = dayKey(new Date())
  const endKey = today > lastKey ? today : lastKey

  const start = dayStart(firstKey).getTime()
  const end = Math.max(dayStart(endKey).getTime(), start + 86400000)
  const span = end - start
  const at = (key) => Math.min(100, Math.max(0, ((dayStart(key).getTime() - start) / span) * 100))

  const groups = []
  for (const row of rows) {
    const group = groups[groups.length - 1]
    if (group && group.key === row.key) group.items.push(row)
    else groups.push({ key: row.key, items: [row] })
  }

  const months = []
  for (let ym = firstKey.slice(0, 7); ym <= endKey.slice(0, 7); ym = nextMonth(ym)) {
    const pos = at(`${ym}-01`)
    months.push({
      ym,
      label: `${Number(ym.slice(5))}月`,
      pos,
      // 首尾两个月的字容易探出轴的两端：贴边放，不再居中
      edge: pos < 3 ? 'start' : pos > 97 ? 'end' : '',
    })
  }

  const maxStack = Math.max(...groups.map((group) => group.items.length), 1)
  // 轴上面只留节点：一层高 1.4rem，同一天每多一篇再叠 1.85rem，顶上加一点余量。
  const plotH = 2.1 + (maxStack - 1) * 1.85

  const single = rows.length === 1 || firstKey === lastKey
  const lastPos = at(lastKey)
  // 尾标签靠左半边时从左端展开、靠右半边时从右端展开，永远不探出容器
  const lastStyle = lastPos >= 50 ? { right: `${(100 - lastPos).toFixed(3)}%` } : { left: `${lastPos.toFixed(3)}%` }

  // 跨年时那句说明也要带年份，不然「12月30日 写到 1月2日」看不出先后
  const crossYear = firstKey.slice(0, 4) !== lastKey.slice(0, 4)
  const fullDay = (row) => (crossYear ? `${row.key.slice(0, 4)}年${formatDay(row.at)}` : formatDay(row.at))

  const summary = single
    ? `写在 ${formatDay(rows[0].at)}，${rows.length} 篇。`
    : `从 ${fullDay(rows[0])} 写到 ${fullDay(rows[rows.length - 1])}，${rows.length} 篇。`

  return (
    <div
      className="wline"
      style={{ '--wline-plot': `${plotH.toFixed(2)}rem` }}
      role="group"
      aria-label={`写作时间线：${summary}`}
    >
      <div className="wline__plot">
        <span className="wline__axis" aria-hidden="true" />

        {groups.map((group, gi) => {
          const stem = 0.7 + (group.items.length - 1) * 1.85
          return (
            <div
              key={group.key}
              className="wline__group"
              style={{ left: `${at(group.key)}%`, '--gi': gi }}
            >
              <span className="wline__stem" style={{ height: `${stem}rem` }} aria-hidden="true" />
              {group.items.map((post, i) => {
                const tr = post.titles || {}
                return (
                  <a
                    key={post.id}
                    href={post.href}
                    className="wline__dot"
                    style={{ '--i': i }}
                    data-post-id={post.id}
                    data-at={post.at}
                    data-title={post.title}
                    data-xt-en={tr.en?.title || undefined}
                    data-xt-ja={tr.ja?.title || undefined}
                    data-xt-ko={tr.ko?.title || undefined}
                    aria-label={`${post.title}，${formatDay(post.at)}`}
                  >
                    <span className="wline__mark" aria-hidden="true" />
                  </a>
                )
              })}
            </div>
          )
        })}
      </div>

      <div className="wline__below">
        {/* 月份刻度：窄屏放不下时由 wline-live 收掉互相压住的月份字，刻度线不动 */}
        <div className="wline__months" aria-hidden="true">
          {months.map((month) => (
            <span key={`tick-${month.ym}`} className="wline__tick" style={{ left: `${month.pos}%` }} />
          ))}
          {months.map((month) => (
            <span
              key={month.ym}
              className="wline__month"
              style={
                month.edge === 'start'
                  ? { left: 0, transform: 'none' }
                  : month.edge === 'end'
                    ? { right: 0, transform: 'none' }
                    : { left: `${month.pos}%` }
              }
            >
              {month.label}
            </span>
          ))}
        </div>

        {/* 只有首尾两篇的日期常驻（同一天 / 只有一篇时只写一次） */}
        <div className="wline__ends" aria-hidden="true">
          <span className="wline__end wline__end--first" style={{ left: 0 }}>
            {dayIn(rows[0].at, 'zh')}
          </span>
          {single ? null : (
            <span className="wline__end wline__end--last" style={lastStyle}>
              {dayIn(rows[rows.length - 1].at, 'zh')}
            </span>
          )}
        </div>

        {/* 互动时这里才写字：日期 · 篇名。语言、宽窄、字体变化都由 wline-live 重画。 */}
        <div
          className="wline__detail"
          data-no-lang=""
          role="status"
          aria-live="polite"
          aria-atomic="true"
        />

        <p className="wline__sum">{summary}</p>
      </div>

      <WritingLineLive />
    </div>
  )
}
