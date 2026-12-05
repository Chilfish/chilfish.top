import type { MarkdownHeading } from 'astro'
import { useEffect, useMemo, useState } from 'react'
import { cn } from '~/lib/utils'

interface Props {
  headers: MarkdownHeading[]
  maxDeep: number
}

const depthClass: Record<number, string> = {
  3: 'pl-4',
  4: 'pl-7',
  5: 'pl-10',
  6: 'pl-13',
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
      anchor.setAttribute('tabindex', '-1')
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
    <nav
      aria-label="目录"
      className="sticky top-24 hidden max-h-[calc(100dvh-8rem)] w-56 shrink-0 self-start overflow-y-auto lg:block"
    >
      <p className="mb-3 text-xs font-medium text-muted-foreground">
        本页目录
      </p>
      <ul className="border-l border-border">
        {items.map((header) => {
          const isActive = active === header.slug
          return (
            <li key={header.slug}>
              <a
                href={`#${header.slug}`}
                aria-current={isActive ? 'location' : undefined}
                className={cn(
                  '-ml-px block border-l border-transparent py-1.5 pl-3 text-sm leading-snug text-muted-foreground transition-colors hover:border-border hover:text-foreground',
                  depthClass[header.depth],
                  isActive && 'border-primary font-medium text-foreground',
                )}
              >
                {header.text}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
