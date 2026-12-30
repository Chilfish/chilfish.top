import type { MarkdownLayoutProps, Page } from 'astro'
import type { CollectionEntry } from 'astro:content'
import type { PostSchema } from '~/content.config'

export type {
  NCMType,
  PlaylistSummary,
  RecordSummary,
  RecordSummaryItem,
  Song,
  SongAlbum,
  SongRecord,
} from './music'
export type { PostSchema } from '~/content.config'

export type ContentType = 'blog' | 'note'

export type Post<T extends ContentType = ContentType> = CollectionEntry<T>
export type PostPage<T extends ContentType = ContentType> = Page<Post<T>>

export interface PrevNext {
  title?: string
  link?: string
}

export interface PostProps extends Partial<PostSchema> {
  title: string
  class?: string
}

export interface MainProps extends PostProps {
  frontmatter?: MarkdownLayoutProps<PostProps>['frontmatter']
}
