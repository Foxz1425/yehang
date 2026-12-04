import { getCategories } from './api'
import { getTranslationTitles, langAttrs } from './ai-extras'
import { getPostsPage, getPostRail } from './post-index'
import { listExcerpt } from './excerpt'
import { formatDay, formatHour, readingMinutes } from './format'

/**
 * 文稿列表的「展示层」：把索引行变成页面/接口要的那一份。
 *
 * 服务端页面和 /posts-list 共用这一段，免得两边字段走样：
 *   - 摘句仍然走 lib/excerpt.js 的 listExcerpt（作者选句规则一个字没动）；
 *   - 读时长按正文算；只有索引行、没有正文时按 charCount 估，跟阅读分钟同一口径；
 *   - 译文只取当前这一页的正文（导语要按译文自己的开头取），不再全量读。
 */

function minutesOf(post) {
  if (post.text) return readingMinutes(post.text)
  return Math.max(1, Math.round((post.charCount || 0) / 400))
}

export function buildPostItems(posts, categories = new Map(), translations = {}) {
  return posts.map((post) => {
    const cat = categories.get(post.categoryId)
    const attrs = langAttrs(translations[post.id])
    return {
      id: post.id,
      title: post.title,
      titleAttrs: attrs.title,
      leadAttrs: attrs.lead,
      href: cat ? `/posts/${cat.slug}/${post.slug}` : `/posts/essay/${post.slug}`,
      lead: listExcerpt(post, 80),
      date: post.createdAt,
      day: formatDay(post.createdAt),
      hour: formatHour(post.createdAt),
      minutes: minutesOf(post),
      category: cat?.name || '随笔',
      tags: post.tags || [],
    }
  })
}

/**
 * 文稿页一次取数：分页行 + 分类 + 这一页的译文。
 * @returns 同 getPostsPage，另加 items（展示字段）、degraded、rail（竖轴日期）
 */
export async function loadPostsView({ q = '', tag = '', sort = 'new', page = 1, pageSize, withRail = false } = {}) {
  const data = await getPostsPage({ q, tag, sort, page, pageSize })
  const ids = data.items.map((item) => item.id)
  const [categories, translations, railData] = await Promise.all([
    getCategories().catch(() => new Map()),
    getTranslationTitles(ids, { withText: true }),
    withRail ? getPostRail().catch(() => ({ dates: [], complete: false })) : Promise.resolve(null),
  ])
  return {
    ...data,
    items: buildPostItems(data.items, categories, translations),
    degraded: !data.complete,
    // 竖轴用全部文章的日期（篇数多时已均匀抽样），不随当前页/筛选变化——
    // 它代表「写过的夜」这条总的时间线。
    rail: railData
      ? railData.dates.map((date, index) => ({ key: `${date}-${index}`, day: formatDay(date), hour: formatHour(date) }))
      : [],
  }
}
