import type { APIRoute } from 'astro'
import { redirectMap } from '~/constant/redirects'
import { getAllPosts } from '~/utils'

// 包含 diary：日记旧链同样需要跳转
const posts = await getAllPosts(true)
const slugs = new Set(posts.flat().map(post => post.id))

/**
 * 尝试将打平之前的 url 重定向到新的 url，对于错误的 url 重定向到 404
 */
export const GET: APIRoute = async ({ redirect, url }) => {
  const segments = url.pathname.split('/').filter(Boolean)
  const legacySlug = segments.slice(1).join('/')

  if (slugs.has(legacySlug))
    return redirect(`/posts/${segments[segments.length - 1]}/`)

  const to = redirectMap.find(item => item.from === url.pathname)?.to
  if (to)
    return redirect(to)

  return redirect('/404')
}
