import type { APIRoute } from 'astro'

const ID_PATTERN = /^\d{1,10}$/

/** 反代 Eventernote 的活动封面，避免外链直连与热链失效 */
export const GET: APIRoute = async ({ params, cache }) => {
  const id = params.id
  if (!id || !ID_PATTERN.test(id))
    return new Response('Bad Request', { status: 400 })

  cache.set({ maxAge: 604800, swr: 86400 })

  try {
    const upstream = await fetch(`https://eventernote.s3.amazonaws.com/images/events/${id}.jpg`)
    if (!upstream.ok || !upstream.body)
      return new Response('Not Found', { status: 404 })

    const upstreamType = upstream.headers.get('content-type')
    let contentType = 'image/jpeg'
    if (upstreamType?.startsWith('image/'))
      contentType = upstreamType

    return new Response(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'X-Content-Type-Options': 'nosniff',
      },
    })
  }
  catch {
    return new Response('Bad Gateway', { status: 502 })
  }
}
