import { fileURLToPath } from 'node:url'
import cloudflare from '@astrojs/cloudflare'
import { cacheCloudflare } from '@astrojs/cloudflare/cache'
import { satteri } from '@astrojs/markdown-satteri'
import node from '@astrojs/node'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import { transformerNotationDiff, transformerNotationErrorLevel, transformerNotationFocus, transformerNotationHighlight } from '@shikijs/transformers'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, envField, memoryCache } from 'astro/config'
import { host, imgHost } from './src/constant/config'
import { hastPlugins, mdastPlugins } from './src/plugins'

// 部署平台：默认 Cloudflare Workers；IS_NODE=TRUE 走 node（本地/自托管）
const isNode = process.env.IS_NODE === 'TRUE'

const adapter = isNode
  ? node({ mode: 'standalone' })
  : cloudflare({ prerenderEnvironment: 'node' })

// 路由缓存提供者必须与平台一致：Cloudflare 走边缘 CDN 缓存，node 用进程内内存
const cache = isNode
  ? {
      provider: memoryCache(),
    }
  : {
      provider: cacheCloudflare(),
    }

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
  cache,
  // 预渲染产物 URL 冲突由警告升级为构建失败
  prerenderConflictBehavior: 'error',
  // 缓存策略集中声明，取代路由内手写 Cache-Control 响应头
  // `/feed` 为预渲染静态产物，缓存由 public/_headers 声明
  routeRules: {
    // 外部接口数据，按天缓存并在过期后后台回源
    '/music': { maxAge: 86400, swr: 3600 },
  },
  // 全站未使用 sessions，关闭以避免 Cloudflare 额外 provision KV
  session: false,
  integrations: [
    react(),
    sitemap(),
  ],
  markdown: {
    processor: satteri({
      mdastPlugins,
      hastPlugins,
      features: { rawHtml: true },
    }),
    // Astro 内置 Shiki：双主题只输出 --shiki-light* / --shiki-dark* 变量，
    // 不写内联颜色，明暗完全由 prose.css 按 .dark 切换
    syntaxHighlight: {
      type: 'shiki',
    },
    shikiConfig: {
      themes: {
        light: 'vitesse-light',
        dark: 'vitesse-dark',
      },
      defaultColor: false,
      transformers: [
        transformerNotationDiff(),
        transformerNotationHighlight(),
        transformerNotationFocus(),
        transformerNotationErrorLevel(),
      ],
    },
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
