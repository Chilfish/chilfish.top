import type { ContentType, Post } from '~/types'
import { getCollection } from 'astro:content'

const ADJACENT_WINDOW = 8
const ADJACENT_HALF = ADJACENT_WINDOW / 2

/** 文章 URL 的最后一段（兼容 dev-log/ 等子目录），与路由 /posts/[slug] 保持一致 */
export function postSlug(id: string): string {
  return id.split('/').at(-1) ?? id
}

export function postHref(id: string): string {
  return `/posts/${postSlug(id)}/`
}

/** 标签统一小写并去重，保证 /tags 路由与统计口径一致 */
function normalizeTags(tags: readonly string[]): string[] {
  return [
    ...new Set(tags.map(tag => tag.toLowerCase())),
  ]
}

function withNormalizedTags(post: Post): Post {
  return {
    ...post,
    data: {
      ...post.data,
      tags: normalizeTags(post.data.tags),
    },
  }
}

/** 按修改时间优先、其次发布日期倒序；不修改入参 */
export function sortPostsByDate(posts: readonly Post[]): Post[] {
  const timestamp = (post: Post) =>
    (post.data.modifiedDate ?? post.data.date).valueOf()

  return posts.toSorted((a, b) => timestamp(b) - timestamp(a))
}

export async function getPosts(type: ContentType = 'blog'): Promise<Post[]> {
  const posts = await getCollection(type, ({ data }) => !data.draft)
  return sortPostsByDate(posts.map(withNormalizedTags))
}

export async function getAllPosts(): Promise<[Post[], Post[]]> {
  return Promise.all([
    getPosts('blog'),
    getPosts('note'),
  ])
}

/** blog + note 合并后按时间统一排序，用于归档与上一篇/下一篇 */
export async function getAllPostsSorted(): Promise<Post[]> {
  const [blogs, notes] = await getAllPosts()
  return sortPostsByDate([
    ...blogs,
    ...notes,
  ])
}

export function getPostsByTag(posts: readonly Post[], tag: string) {
  const needle = tag.toLowerCase()
  return posts.filter(({ data }) => data.tags.includes(needle))
}

/** 汇总所有标签及出现次数，按次数降序、同次数按字母序 */
export function countTags(posts: readonly Post[]): [tag: string, count: number][] {
  const counter = new Map<string, number>()

  for (const { data } of posts) {
    for (const tag of data.tags) {
      counter.set(tag, (counter.get(tag) ?? 0) + 1)
    }
  }

  return [
    ...counter.entries(),
  ].toSorted(
    ([aTag, aCount], [bTag, bCount]) => bCount - aCount || aTag.localeCompare(bTag),
  )
}

/** 摊平所有标签并小写化（保留重复），供需要原始标签流的场景使用 */
export function filterTags(posts: readonly Post[]): string[] {
  return posts.flatMap(({ data }) => data.tags.map(tag => tag.toLowerCase()))
}

/**
 * 获取当前文章附近的若干篇文章，用于详情页侧边导航。
 * 入参可以是完整 id 或 URL slug，统一按 slug 比对。
 */
export async function getAdjacentPosts(slug: string, type: ContentType = 'blog') {
  const posts = await getPosts(type)
  const target = postSlug(slug)
  const index = posts.findIndex(post => postSlug(post.id) === target)

  if (index === -1)
    return []

  const start = Math.max(0, Math.min(index - ADJACENT_HALF, posts.length - ADJACENT_WINDOW))

  return posts
    .slice(start, start + ADJACENT_WINDOW)
    .map(post => ({
      title: post.data.title,
      slug: post.id,
    }))
}
