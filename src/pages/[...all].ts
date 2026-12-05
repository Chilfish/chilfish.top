import type { APIRoute } from 'astro'
import { redirectMap } from '~/constant/redirects'
import { getAllPosts, postHref } from '~/utils'

const posts = await getAllPosts()
/** 旧链形如 /blog/<id>、/note/<id>，id 可能带子目录（dev-log/foo） */
const collections = new Set<string>(['blog', 'note'])
const ids = new Set(posts.flat().map(post => post.id))

/**
 * 兜底路由：
 * - 打平前的旧文章 URL（/blog/<id>、/note/<id>）→ /posts/<slug>/
 * - 社交短链 → 站外地址
 * - 其余 → 404
 */
export const GET: APIRoute = async ({ redirect, url }) => {
  const [first, ...rest] = url.pathname.split('/').filter(Boolean)
  const legacyId = rest.join('/')

  if (collections.has(first) && ids.has(legacyId))
    return redirect(postHref(legacyId), 301)

  const target = redirectMap.get(url.pathname)
  if (target)
    return redirect(target, 302)

  return redirect('/404', 302)
}
