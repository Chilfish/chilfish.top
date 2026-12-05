import type { HastPluginList, MdastPluginList } from 'satteri'
import { markdownToHtml } from 'satteri'
import { emojiPlugin } from './emoji'
import { imagePlugin } from './image'
import { linkPlugin } from './link'

export * from './emoji'
export * from './image'
export * from './link'

const features = { rawHtml: true } as const

export const mdastPlugins: MdastPluginList = [
  emojiPlugin(),
]

export const hastPlugins: HastPluginList = [
  imagePlugin({ isRss: false }),
  linkPlugin(),
]

const rssHastPlugins: HastPluginList = [
  imagePlugin({ isRss: true }),
  linkPlugin(),
]

/**
 * markdown 转 HTML 的编译器（RSS 用）
 * @param markdown markdown 文本
 */
export async function markdownCompiler(markdown: string) {
  const { html } = await markdownToHtml(markdown, {
    features,
    mdastPlugins,
    hastPlugins: rssHastPlugins,
  })

  return html
}
