import { describe, expect, it } from 'vitest'
import { markdownCompiler } from './index'

describe('markdownCompiler', () => {
  it('externalLink_addsTargetAndRel', async () => {
    const html = await markdownCompiler('[Astro](https://astro.build)')

    expect(html).toContain('target="_blank"')
    expect(html).toContain('noopener')
  })

  it('internalMarkdownLink_rewritesToDirectoryForm', async () => {
    const html = await markdownCompiler('[post](./other-post.md)')

    expect(html).toContain('href="./other-post/"')
  })

  it('imageOnlyParagraph_becomesFigureWithCaption', async () => {
    const html = await markdownCompiler('![cover](https://p.chilfish.top/a.webp)')

    expect(html).toContain('<figure>')
    expect(html).toContain('<figcaption>cover</figcaption>')
  })

  it('rssMode_keepsOriginalImageSrc', async () => {
    const html = await markdownCompiler('![cover](https://p.chilfish.top/a.webp)')

    expect(html).toContain('src="https://p.chilfish.top/a.webp"')
    expect(html).not.toContain('data-src')
  })

  it('knownShortcode_rendersAccessibleEmoji', async () => {
    const html = await markdownCompiler('done :white_check_mark:')

    expect(html).toContain('role="img"')
    expect(html).toContain('✅')
  })

  it('unknownShortcode_staysLiteral', async () => {
    const html = await markdownCompiler('not a code :definitely_not_an_emoji:')

    expect(html).toContain(':definitely_not_an_emoji:')
  })
})
