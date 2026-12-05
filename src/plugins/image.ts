import type { Element, Properties } from 'hast'
import { defineHastPlugin } from 'satteri'

interface ImagePropsOptions {
  isRss: boolean
}

function toLazyProperties(properties: Properties, isRss: boolean): Properties {
  const src = properties.src as string | undefined

  return {
    ...properties,
    decoding: 'async',
    loading: 'lazy',
    referrerPolicy: 'same-origin',
    src: isRss ? src : '/placeholder.webp',
    ...(isRss
      ? {}
      : { dataSrc: src }),
    alt: isRss ? properties.alt : 'image',
  }
}

function isImageOnlyParagraph(node: Element) {
  return node.children.length >= 1
    && node.children[0].type === 'element'
    && node.children[0].tagName === 'img'
}

function createFigureCaption(value: string): Element {
  return {
    type: 'element',
    tagName: 'figcaption',
    properties: {},
    children: [
      { type: 'text', value },
    ],
  }
}

/**
 * 把 Markdown 图片转成带占位图的 figure，并给手写 `<figure>` 内的图片补懒加载属性
 */
export function imagePlugin(options: ImagePropsOptions) {
  const { isRss } = options

  return defineHastPlugin({
    name: 'figure-image',
    element: {
      filter: ['p', 'img'],
      visit(node, ctx) {
        if (node.tagName === 'p') {
          if (!isImageOnlyParagraph(node))
            return

          const img = node.children[0] as Element
          const alt = (img.properties?.alt as string) ?? ''

          ctx.setField(img, 'properties', toLazyProperties(img.properties ?? {}, isRss))
          ctx.setField(node, 'tagName', 'figure')
          ctx.appendChild(node, createFigureCaption(alt))
          return
        }

        const parent = ctx.parent(node)
        const insideFigure = parent?.type === 'element' && parent.tagName === 'figure'

        if (insideFigure && !node.properties?.dataSrc)
          ctx.setField(node, 'properties', toLazyProperties(node.properties ?? {}, isRss))
      },
    },
  })
}
