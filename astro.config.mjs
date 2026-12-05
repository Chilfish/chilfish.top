import { fileURLToPath } from 'node:url'
import { unified } from '@astrojs/markdown-remark'
import node from '@astrojs/node'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import vercel from '@astrojs/vercel'
import tailwindcss from '@tailwindcss/vite'
import expressiveCode from 'astro-expressive-code'
import { defineConfig, envField } from 'astro/config'
import { host, imgHost } from './src/constant/config'
import { rehypePlugins, remarkPlugins } from './src/plugins'

const isNode = process.env.IS_NODE === 'TRUE'

const {
  NCM_API = '',
  NCM_UID = 1,
} = import.meta.env

// https://astro.build/config
export default defineConfig({
  site: host,
  // SSR mode
  output: 'server',
  adapter: isNode
    ? node({ mode: 'standalone' })
    : vercel({}),
  integrations: [
    react(),
    sitemap(),
    expressiveCode({
      themes: ['vitesse-dark'],
      themeCssSelector: theme => `html.${theme.type}`,
      useThemedScrollbars: false,
      useThemedSelectionColors: false,
      styleOverrides: {
        borderRadius: '0.625rem',
        frames: {
          editorActiveTabIndicatorTopColor: 'transparent',
        },
      },
    }),
  ],
  markdown: {
    processor: unified({
      remarkPlugins,
      rehypePlugins,
    }),
  },
  prefetch: true,
  image: {
    domains: [
      imgHost.replace(/https?:\/\//, ''),
    ],
  },
  vite: {
    plugins: [
      tailwindcss(),
    ],
    resolve: {
      alias: {
        '~': fileURLToPath(new URL('./src', import.meta.url)),
        '@assets': fileURLToPath(new URL('./src/assets', import.meta.url)),
        '@cp': fileURLToPath(new URL('./src/components', import.meta.url)),
        '@layouts': fileURLToPath(new URL('./src/layouts', import.meta.url)),
      },
    },
  },
  env: {
    schema: {
      NCM_API: envField.string({
        context: 'server',
        default: NCM_API,
        access: 'public',
      }),
      NCM_UID: envField.number({
        context: 'server',
        default: NCM_UID,
        access: 'public',
      }),
    },
  },
})
