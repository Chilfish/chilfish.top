import type { MarkdownHeading } from 'astro'
import { useEffect, useMemo, useState } from 'react'
import { cn } from '~/lib/utils'

interface Props {
  headers: MarkdownHeading[]
  maxDeep: number
}

const depthClass: Record<number, string> = {
  3: 'pl-6',
  4: 'pl-8',
  5: 'pl-10',
  6: 'pl-[2.6rem]',
}

export default function TableOfContent({ headers, maxDeep }: Props) {
  const items = useMemo(
    () => headers.filter(header => header.depth <= maxDeep),
    [headers, maxDeep],
  )
  const [active, setActive] = useState(() => items[0]?.slug ?? '')

  useEffect(() => {
    const headings = items
      .map(header => document.getElementById(header.slug))
      .filter((el): el is HTMLElement => Boolean(el))

    for (const heading of headings) {
      if (heading.querySelector(':scope > .anchor'))
        continue

      const anchor = document.createElement('a')
      anchor.className = 'anchor'
      anchor.href = `#${heading.id}`
      anchor.textContent = '#'
      anchor.setAttribute('aria-hidden', 'true')
      heading.prepend(anchor)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting)
            setActive(entry.target.id)
        }
      },
      { rootMargin: '0px 0px -75% 0px', threshold: 0 },
    )

    headings.forEach(heading => observer.observe(heading))

    return () => observer.disconnect()
  }, [items])

  return (
    <aside className="mb-4 hidden w-1/5 flex-1 transition-opacity md:block">
      <nav className="sticky top-16">
        <span className="mb-2 block text-xl font-bold">目录</span>
        <ol className="h-[85vh] overflow-y-auto pb-4">
          {items.map(header => (
            <li
              key={header.slug}
              className={cn(
                'mt-2 text-sm leading-6 underline underline-offset-2 hover:text-primary',
                depthClass[header.depth],
                active === header.slug && 'text-primary',
              )}
            >
              <a href={`#${header.slug}`}>{header.text}</a>
            </li>
          ))}
        </ol>
      </nav>
    </aside>
  )
}
