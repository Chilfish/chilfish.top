export * from './date'
export * from './fetchMusic'
export * from './post'

export function linkTarget(url?: string) {
  return url?.startsWith('http')
    ? '_blank'
    : '_self'
}
