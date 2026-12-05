import { describe, expect, it } from 'vitest'
import { redirectMap } from './redirects'

describe('redirectMap', () => {
  it('allFromPaths_startWithSlash', () => {
    for (const from of redirectMap.keys()) {
      expect(from.startsWith('/')).toBe(true)
    }
  })

  it('allTargets_areAbsoluteUrls', () => {
    for (const to of redirectMap.values()) {
      expect(() => new URL(to)).not.toThrow()
    }
  })

  it('githubShortcut_resolvesToGitHub', () => {
    expect(redirectMap.get('/github')).toBe('https://github.com/Chilfish')
  })
})
