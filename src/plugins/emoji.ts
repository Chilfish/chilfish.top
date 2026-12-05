import { defineMdastPlugin } from 'satteri'

/**
 * 项目内用到的 emoji 短码。未收录的短码保持字面量，不做转换
 */
const EMOJI: Record<string, string> = {
  white_check_mark: '✅',
  white_large_square: '⬜',
  construction: '🚧',
  x: '❌',
}

const SHORTCODE = /:[\w-]+:/g

function toLabel(shortcode: string) {
  return `${shortcode.replace(/_|-(?!1)/g, ' ')} emoji`
}

/**
 * 将 `:shortcode:` 转为带无障碍标注的 emoji
 */
export function emojiPlugin() {
  return defineMdastPlugin({
    name: 'emoji',
    text(node, ctx) {
      const value = node.value
      if (!value.includes(':'))
        return

      const parts: Parameters<typeof ctx.replaceNode>[1] = []
      let cursor = 0

      for (const match of value.matchAll(SHORTCODE)) {
        const emoji = EMOJI[match[0].slice(1, -1)]
        if (!emoji)
          continue

        const index = match.index ?? 0
        if (index > cursor) {
          parts.push({
            type: 'text',
            value: value.slice(cursor, index),
          })
        }

        const label = toLabel(match[0].slice(1, -1))
        parts.push({
          type: 'html',
          value: `<span role="img" aria-label="${label}">${emoji}</span>`,
        })

        cursor = index + match[0].length
      }

      if (!parts.length)
        return

      if (cursor < value.length) {
        parts.push({
          type: 'text',
          value: value.slice(cursor),
        })
      }

      ctx.replaceNode(node, parts)
    },
  })
}
