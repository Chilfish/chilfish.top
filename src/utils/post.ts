import type { ContentType, Post } from '~/types'
import { getCollection } from 'astro:content'

const DIARY_TAG = 'diary'
const ADJACENT_WINDOW = 8
const ADJACENT_HALF = ADJACENT_WINDOW / 2

/** 标签统一小写并去重，保证 /tags 路由与统计口径一致 */
function normalizeTags(tags: string[]): string[] {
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
export function sortPostsByDate(posts: Post[]): Post[] {
  const timestamp = (post: Post) =>
    (post.data.modifiedDate ?? post.data.date).valueOf()

  return posts.toSorted((a, b) => timestamp(b) - timestamp(a))
}

export async function getAllPosts(includeDiary: boolean = false): Promise<[Post[], Post[]]> {
  const [blogs, notes] = await Promise.all([
    getPosts('blog', includeDiary),
    getPosts('note'),
  ])
  return [blogs, notes]
}

export async function getPosts(
  type: ContentType = 'blog',
  includeDiary: boolean = false,
): Promise<Post[]> {
  const allPosts = await getCollection(type, ({ data }) => !data.draft)

  const posts = allPosts.filter(({ data }) =>
    includeDiary || !data.tags.includes(DIARY_TAG),
  )

  return sortPostsByDate(posts.map(withNormalizedTags))
}

export function getPostsByTag(posts: Post[], tag: string) {
  return posts.filter(({ data }) => data.tags.includes(tag))
}

export function filterTags(posts: Post[]) {
  return posts
    .flatMap(post => post.data.tags)
    .map(tag => tag.toLowerCase())
}

/**
 * 获取当前文章附近的 8 篇文章，用于详情页侧边导航
 */
export async function getAdjacentBlogs(slug: string, type: ContentType = 'blog') {
  const posts = await getPosts(type)
  const index = posts.findIndex(post => post.id === slug)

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
