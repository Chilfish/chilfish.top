import type { Post } from '~/types'
import { describe, expect, it } from 'vitest'
import { filterTags, getPostsByTag, sortPostsByDate } from './post'

function makePost(id: string, data: Partial<Post['data']> = {}): Post {
  return {
    id,
    collection: 'blog',
    data: {
      title: id,
      date: new Date('2024-01-01'),
      tags: ['blog'],
      keywords: 'Blog',
      author: 'Chilfish',
      description: '',
      draft: false,
      ...data,
    },
  } as unknown as Post
}

describe('sortPostsByDate', () => {
  it('usesModifiedDate_ordersByModifiedFirst', () => {
    const older = makePost('older', {
      date: new Date('2024-01-01'),
    })
    const modified = makePost('modified', {
      date: new Date('2020-01-01'),
      modifiedDate: new Date('2025-01-01'),
    })

    expect(sortPostsByDate([older, modified]).map(post => post.id))
      .toEqual(['modified', 'older'])
  })

  it('noModifiedDate_ordersByDateDesc', () => {
    const a = makePost('a', {
      date: new Date('2024-01-01'),
    })
    const b = makePost('b', {
      date: new Date('2025-01-01'),
    })

    expect(sortPostsByDate([a, b]).map(post => post.id)).toEqual(['b', 'a'])
  })

  it('input_doesNotMutateOriginalArray', () => {
    const posts = [
      makePost('a', {
        date: new Date('2024-01-01'),
      }),
      makePost('b', {
        date: new Date('2025-01-01'),
      }),
    ]

    sortPostsByDate(posts)

    expect(posts.map(post => post.id)).toEqual(['a', 'b'])
  })
})

describe('getPostsByTag', () => {
  it('matchingTag_returnsOnlyTaggedPosts', () => {
    const posts = [
      makePost('a', {
        tags: ['blog', 'astro'],
      }),
      makePost('b', {
        tags: ['blog'],
      }),
    ]

    expect(getPostsByTag(posts, 'astro').map(post => post.id)).toEqual(['a'])
  })

  it('absentTag_returnsEmptyArray', () => {
    expect(getPostsByTag([
      makePost('a'),
    ], 'nope')).toEqual([])
  })
})

describe('filterTags', () => {
  it('mixedCaseTags_returnsAllLowercased', () => {
    const posts = [
      makePost('a', {
        tags: ['Astro', 'BLOG'],
      }),
      makePost('b', {
        tags: ['blog'],
      }),
    ]

    expect(filterTags(posts)).toEqual(['astro', 'blog', 'blog'])
  })
})
