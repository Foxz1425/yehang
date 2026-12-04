import PageHead from '../../components/page-head'
import { notFound } from 'next/navigation'
import { isOn } from '../../lib/site-config'
import Reveal from '../../components/reveal'
import LogRail from '../../components/log-rail'
import { LOG } from '../../lib/log'
import logI18n from '../../lib/log-i18n.json'

export const metadata = { title: '迭代' }

// 迭代记录的译文是 236-translate-log.cjs 用 DeepSeek 一次翻好的，
// 存在 lib/log-i18n.json；页面照旧渲染中文，语言层切过去时只换字。
const BY_VER = new Map((logI18n.items || []).map((item) => [item.ver, item]))

function langAttrs(entry, index) {
  const tr = BY_VER.get(entry.ver)
  if (!tr) return {}
  const attrs = {}
  for (const code of ['ja', 'ko', 'en']) {
    const line = tr.lines?.[code]?.[index]
    if (line) attrs[`data-t-${code}`] = line
  }
  return attrs
}

function titleAttrs(entry) {
  const tr = BY_VER.get(entry.ver)
  if (!tr) return {}
  const attrs = {}
  for (const code of ['ja', 'ko', 'en']) {
    if (tr.title?.[code]) attrs[`data-t-${code}`] = tr.title[code]
  }
  return attrs
}

export default function LogPage() {
  if (!isOn('log')) notFound()
  return (
    <>
      <PageHead title="迭代" lead="只记大事件。一行一句，写给自己看。" />

      <section className="section">
        <div className="shell">
          <div className="log-wrap">
            {/* v64：这条轴跟着滚，读到哪儿长到哪儿 */}
            <LogRail />
            <Reveal as="ol" className="log-list">
              {LOG.map((entry, i) => (
                <Reveal as="li" className="log-item" key={entry.ver} delay={Math.min(i, 5) * 0.05}>
                  <div className="log-item__when">
                    <span className="log-item__ver">{entry.ver}</span>
                    <span className="log-item__at">{entry.at}</span>
                  </div>
                  <div className="log-item__body">
                    <h2 className="log-item__title" {...titleAttrs(entry)}>
                      {entry.title}
                    </h2>
                    <ul className="log-item__lines">
                      {entry.lines.map((line, idx) => (
                        <li key={line} {...langAttrs(entry, idx)}>
                          {line}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              ))}
            </Reveal>
          </div>
        </div>
      </section>
    </>
  )
}
