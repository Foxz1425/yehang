'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import Reveal from './reveal'

const SORTS = [
  { key: 'new', label: '最新写过' },
  { key: 'old', label: '最早写过' },
]

const STORE_KEY = 'yehang:posts-view'
const DEBOUNCE = 220

function paramsToQuery({ q = '', tag = '', sort = 'new', page = 1 }) {
  const sp = new URLSearchParams()
  if (q) sp.set('q', q)
  if (tag) sp.set('tag', tag)
  if (sort && sort !== 'new') sp.set('sort', sort)
  if (page > 1) sp.set('page', String(page))
  return sp.toString()
}

function hrefFor(params) {
  const qs = paramsToQuery(params)
  return qs ? `/posts?${qs}` : '/posts'
}

/**
 * 文稿页的筛选器（第二阶段收尾改）。
 *
 * 以前是服务端把前 50 篇连正文一起塞进来，这里在内存里搜/筛/排。
 * 篇数一多，搜索就只能搜到已加载的那 50 篇，再往后的文章「搜不到」。
 *
 * 现在：
 *   - 首屏那一页由服务端渲染（没有 JS 也能看、也能用搜索表单）；
 *   - 改搜索词 / 标签 / 排序 / 翻页时，向 /posts-list 取一页（20 条），
 *     查询在库里覆盖全部已发布文章，不是只查当前这一页；
 *   - 搜索词、标签、排序、页码都写回地址栏；从文章退回来时按同一串 query 还原，
 *     sessionStorage 只作为「直接回到 /posts 时恢复上次视图」的兜底。
 *
 * 版式不变：工具条、标签组、排序组、条目、左栏日期记号都在原处；
 * 只有确实需要翻页（篇数 > 20）才在列表下面多一行「上一页 / 第几页 / 下一页」。
 */
export default function PostsExplorer({
  items = [],
  tags = [],
  total = 0,
  allCount = 0,
  page = 1,
  pageCount = 1,
  initialQuery = '',
  initialTag = '',
  initialSort = 'new',
  degraded = false,
}) {
  const [query, setQuery] = useState(initialQuery)
  const [tag, setTag] = useState(initialTag)
  const [sort, setSort] = useState(SORTS.some((s) => s.key === initialSort) ? initialSort : 'new')
  const [view, setView] = useState({ items, tags, total, page, pageCount, degraded })
  const [loading, setLoading] = useState(false)

  const skipSave = useRef(true)
  const stateRef = useRef({ query: initialQuery, tag: initialTag, sort: initialSort, page })
  const abortRef = useRef(null)
  const timerRef = useRef(0)
  const listRef = useRef(null)

  stateRef.current = { query, tag, sort, page: view.page }

  async function fetchPage(next) {
    const params = { ...next }
    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setLoading(true)
    try {
      const res = await fetch(`/posts-list?${paramsToQuery(params)}`, {
        signal: controller.signal,
        cache: 'no-store',
        headers: { accept: 'application/json' },
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      if (controller.signal.aborted) return
      setView({
        items: json.items || [],
        tags: json.tags || [],
        total: json.total || 0,
        page: json.page || 1,
        pageCount: json.pageCount || 1,
        degraded: Boolean(json.degraded),
      })
      window.history.replaceState(null, '', hrefFor({ ...params, page: json.page || 1 }))
    } catch (error) {
      if (!controller.signal.aborted) {
        // 取不到就保留上一屏，不要清空；页面上已经有降级提示
        setView((prev) => ({ ...prev, degraded: true }))
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  function update(next, { immediate = false, scroll = false } = {}) {
    const merged = { q: query, tag, sort, page: view.page, ...next }
    setQuery(merged.q)
    setTag(merged.tag)
    setSort(merged.sort)
    if (scroll) {
      listRef.current?.scrollIntoView({ block: 'start' })
    }
    window.clearTimeout(timerRef.current)
    if (immediate) fetchPage(merged)
    else timerRef.current = window.setTimeout(() => fetchPage(merged), DEBOUNCE)
  }

  // 直接回到 /posts 时，把上一次的搜索/筛选/排序拿回来（地址栏里有 query 时以地址栏为准）
  useEffect(() => {
    if (initialQuery || initialTag || initialSort !== 'new') return
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(STORE_KEY) || 'null')
      if (!saved || typeof saved !== 'object') return
      const next = {
        q: typeof saved.query === 'string' ? saved.query : '',
        tag: typeof saved.tag === 'string' ? saved.tag : '',
        sort: saved.sort === 'old' ? 'old' : 'new',
        page: 1,
      }
      if (!next.q && !next.tag && next.sort === 'new') return
      setQuery(next.q)
      setTag(next.tag)
      setSort(next.sort)
      fetchPage(next)
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 第一次挂载不写，等上面的恢复跑完；之后每次改动都记一笔。
  // 使用防抖避免频繁写入 sessionStorage
  useEffect(() => {
    if (skipSave.current) {
      skipSave.current = false
      return
    }

    const task = new Promise((resolve) => {
      timerRef.current = window.setTimeout(() => {
        try {
          window.sessionStorage.setItem(STORE_KEY, JSON.stringify({ query, tag, sort }))
        } catch {}
        resolve()
      }, 500) // 防抖：500ms 后再保存
    })

    return () => {
      window.clearTimeout(timerRef.current)
      task.catch(() => {})
    }
  }, [query, tag, sort])

  // 客户端换了一批条目，语言层要重新切一次（新节点上是中文 + data-t-xx）
  // 使用 microtask 延迟分发，避免同帧多次事件
  useEffect(() => {
    const task = Promise.resolve().then(() => {
      window.dispatchEvent(new Event('yehang:lang-reapply'))
    })
    return () => task.catch(() => {})
  }, [view.items])

  useEffect(() => {
    return () => {
      window.clearTimeout(timerRef.current)
      abortRef.current?.abort()
    }
  }, [])

  const tagList = useMemo(() => (Array.isArray(view.tags) ? view.tags : []), [view.tags])
  const shown = view.items

  return (
    <div className={`explorer${loading ? ' is-loading' : ''}`} aria-busy={loading ? 'true' : 'false'}>
      <div className="explorer__tools">
        <form
          className="search"
          action="/posts"
          method="get"
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            update({ q: query.trim(), page: 1 }, { immediate: true })
          }}
        >
          <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            name="q"
            value={query}
            placeholder="搜标题、摘要或关键词"
            onChange={(e) => {
              setQuery(e.target.value)
              window.clearTimeout(timerRef.current)
              timerRef.current = window.setTimeout(
                () => fetchPage({ q: e.target.value.trim(), tag, sort, page: 1 }),
                DEBOUNCE
              )
            }}
            aria-label="搜索文稿"
          />
          {/* 没有 JS 时提交这个表单，查询落到地址栏，服务端照样按同一套规则搜全部文章 */}
          {tag ? <input type="hidden" name="tag" value={tag} /> : null}
          {sort !== 'new' ? <input type="hidden" name="sort" value={sort} /> : null}
        </form>

        {/* 两件事分开：左边按标签挑，右边按时间排（v80） */}
        <div className="explorer__filters">
          <div className="filters" role="group" aria-label="按标签">
            <button
              type="button"
              className={`filter ${tag === '' ? 'is-on' : ''}`}
              aria-pressed={tag === ''}
              onClick={() => update({ tag: '', page: 1 }, { immediate: true })}
            >
              全部
              <span className="filter__count">{allCount || view.total}</span>
            </button>
            {tagList.map(([name, count]) => (
              <button
                key={name}
                type="button"
                className={`filter ${tag === name ? 'is-on' : ''}`}
                aria-pressed={tag === name}
                onClick={() => update({ tag: tag === name ? '' : name, page: 1 }, { immediate: true })}
              >
                {name}
                <span className="filter__count">{count}</span>
              </button>
            ))}
          </div>

          <div className="sorts" role="group" aria-label="排序">
            {SORTS.map((s) => (
              <button
                key={s.key}
                type="button"
                className={`sort ${sort === s.key ? 'is-on' : ''}`}
                aria-pressed={sort === s.key}
                onClick={() => update({ sort: s.key, page: 1 }, { immediate: true })}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {view.degraded ? (
          <p className="explorer__note" role="status">
            {view.total > 0
              ? `索引暂时不可用，只显示最近 ${view.total} 篇（不是全量）。`
              : '文章索引暂时读不到，稍后再试。'}
          </p>
        ) : null}
      </div>

      <div ref={listRef} tabIndex={-1} className="explorer__list">
        {shown.length ? (
          <ul className="entries">
            {shown.map((item, i) => (
              <Reveal as="li" key={item.id} delay={Math.min(i, 6) * 0.05}>
                <Link className="entry" href={item.href} prefetch={false}>
                  <div className="entry__main">
                    <h2 className="entry__title" {...(item.titleAttrs || {})}>
                      {item.title}
                    </h2>
                    {item.lead ? (
                      <p className="entry__lead" {...(item.leadAttrs || {})}>
                        {item.lead}
                      </p>
                    ) : null}
                  </div>
                  <div className="entry__when">
                    <span>{item.day}</span>
                    <span className="entry__hour">{item.hour}</span>
                    <span>{`约 ${item.minutes} 分钟`}</span>
                    {item.tags.length ? (
                      <span className="entry__tags">
                        {item.tags.map((t) => (
                          <span key={t}>{t}</span>
                        ))}
                      </span>
                    ) : null}
                  </div>
                </Link>
              </Reveal>
            ))}
          </ul>
        ) : (
          <p className="empty">没有匹配的文字。换个关键词，或者点「全部」。</p>
        )}
      </div>

      {view.pageCount > 1 ? (
        <nav className="archive__pager" aria-label="翻页">
          {view.page > 1 ? (
            <a
              className="archive__pager-link"
              href={hrefFor({ q: query, tag, sort, page: view.page - 1 })}
              onClick={(e) => {
                e.preventDefault()
                update({ page: view.page - 1 }, { immediate: true, scroll: true })
              }}
            >
              上一页
            </a>
          ) : (
            <span className="archive__pager-link is-off">上一页</span>
          )}
          <span className="archive__pager-pos">{`第 ${view.page} / ${view.pageCount} 页`}</span>
          {view.page < view.pageCount ? (
            <a
              className="archive__pager-link"
              href={hrefFor({ q: query, tag, sort, page: view.page + 1 })}
              onClick={(e) => {
                e.preventDefault()
                update({ page: view.page + 1 }, { immediate: true, scroll: true })
              }}
            >
              下一页
            </a>
          ) : (
            <span className="archive__pager-link is-off">下一页</span>
          )}
        </nav>
      ) : null}
    </div>
  )
}
