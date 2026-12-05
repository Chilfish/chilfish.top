import { fileURLToPath } from 'node:url'
import cloudflare from '@astrojs/cloudflare'
import { satteri } from '@astrojs/markdown-satteri'
import node from '@astrojs/node'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'
import expressiveCode from 'astro-expressive-code'
import { defineConfig, envField } from 'astro/config'
import { host, imgHost } from './src/constant/config'
import { hastPlugins, mdastPlugins } from './src/plugins'

// 部署平台：默认 Cloudflare Workers；IS_NODE=TRUE 走 node（本地/自托管）
const isNode = process.env.IS_NODE === 'TRUE'

const adapter = isNode
  ? node({ mode: 'standalone' })
  : cloudflare()

const {
  NCM_API = '',
  NCM_UID = 1,
} = import.meta.env

// https://astro.build/config
export default defineConfig({
  site: host,
  // SSR mode
  output: 'server',
  adapter,
  // 全站未使用 sessions，关闭以避免 Cloudflare 额外 provision KV
  session: false,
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
    processor: satteri({
      mdastPlugins,
      hastPlugins,
      features: { rawHtml: true },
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
