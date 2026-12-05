import { defineHastPlugin } from 'satteri'

function isExternalLink(href: string) {
  return href.startsWith('http') || href.startsWith('//')
}

/**
 * 外链补 `target` / `rel`，站内 `.md` 链接改写为目录形式
 */
export function linkPlugin() {
  return defineHastPlugin({
    name: 'link-rewrite',
    element: {
      filter: ['a'],
      visit(node, ctx) {
        const href = node.properties?.href
        if (typeof href !== 'string')
          return

        const properties = { ...node.properties }

        if (isExternalLink(href)) {
          properties.target = '_blank'
          properties.rel = ['noopener', 'nofollow']
        }
        else {
          properties.href = href.replace(/\.md$/i, '/')
        }

        ctx.setField(node, 'properties', properties)
      },
    },
  })
}
