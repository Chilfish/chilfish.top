import type { RSSFeedItem } from '@astrojs/rss'
import type { APIRoute } from 'astro'
import rss from '@astrojs/rss'
import { host } from '~/constant'
import { markdownCompiler } from '~/plugins'
import { getPosts, postHref } from '~/utils'

const EXCLUDED_TAGS = new Set(['forks'])
const FEED_LIMIT = 15

export const GET: APIRoute = async (context) => {
  const blogs = await getPosts('blog')

  const items: RSSFeedItem[] = await Promise.all(
    blogs
      .filter(({ data }) => !data.tags.some(tag => EXCLUDED_TAGS.has(tag)))
      .slice(0, FEED_LIMIT)
      .map(async ({ data, id, body }) => ({
        title: data.title,
        description: data.description,
        pubDate: data.date,
        author: data.author,
        link: postHref(id),
        content: await markdownCompiler(body ?? ''),
      })),
  )

  const response = await rss({
    title: 'Chilfish’s Blog',
    description: 'Chilfish’s Blog',
    site: context.site ?? host,
    items,
    customData: `<language>zh-cn</language>
<follow_challenge>
  <feedId>57645530191768577</feedId>
  <userId>41455408951018496</userId>
</follow_challenge>`,
  })

  context.cache.set({ maxAge: 86400, swr: 3600 })
  return response
}
