/**
 * 本地研发用的 mock API（只在 YEHANG_LOCAL_MOCK=1 时被 lib/api.js 调用）。
 *
 * 返回值形状和 lib/api.js 里那几个函数完全一致，页面不需要知道自己拿的是
 * 本地数据还是线上 mx-core。所有内容来自 mock/fixtures.js，不发起网络请求。
 */

import { categories, commentCounts, links, owner, posts, site } from '../../mock/fixtures.js'

const categoryMap = new Map(categories.map((category) => [String(category.id), category]))
const bySlug = new Map(posts.map((post) => [post.slug, post]))

function normalizePost(post) {
  return {
    id: String(post.id),
    title: post.title || '无题',
    slug: post.slug,
    summary: post.summary || '',
    text: post.text || '',
    content: post.content || null,
    content_format: post.content_format || 'markdown',
    tags: post.tags || [],
    categoryId: String(post.category_id || post.categoryId || ''),
    createdAt: post.created_at || post.createdAt || null,
    modifiedAt: post.modified_at || post.modifiedAt || null,
    readCount: post.read_count || 0,
  }
}

export function localGetSite() {
  return {
    title: site.title,
    description: site.description,
    author: site.author,
    icon: site.icon || '',
  }
}

export function localGetOwner() {
  return owner
}

export function localGetPosts(size = 20) {
  return posts.slice(0, size).map(normalizePost)
}

export function localGetLinks() {
  return links.map((link) => ({ ...link }))
}

export function localGetCategories() {
  return new Map(categoryMap)
}

export function localGetPost(categorySlug, slug) {
  const post = bySlug.get(String(slug))
  const category = post ? categoryMap.get(String(post.category_id)) : null
  if (!post || !category || category.slug !== String(categorySlug)) {
    throw new Error(`[mock-api] 找不到文章：${categorySlug}/${slug}`)
  }
  return {
    ...post,
    images: Array.isArray(post.images) ? [...post.images] : [],
    content: post.content || null,
    content_format: post.content_format || 'markdown',
  }
}

export function localGetCommentCount(refId) {
  return Number(commentCounts[String(refId)] || 0)
}
