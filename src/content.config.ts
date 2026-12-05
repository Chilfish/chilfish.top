import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { defineCollection } from 'astro:content'

const postSchema = z.object({
  title: z.string().min(1),
  date: z.date(),
  cover: z.string().optional(),
  tags: z.array(z.string()).default(['blog']),
  keywords: z.string().default('Blog'),
  author: z.string().default('Chilfish'),
  description: z.string().default(''),
  draft: z.boolean().default(false),
  modifiedDate: z.date().optional(),
  maxDepthTOC: z.number().int().min(1).max(6).optional(),
})

export type PostSchema = z.infer<typeof postSchema>

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: postSchema,
})

const note = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/note' }),
  schema: postSchema,
})

export const collections = { blog, note }
