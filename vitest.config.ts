/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config'

// configFile: false 跳过加载 astro.config.mjs，
// 避免把 Cloudflare adapter 的 dev 插件拉进 vitest（workerd 在 Node 下 configureServer 报
// `module is not defined`）。测试只依赖 astro:content 等核心虚拟模块，无需 adapter。
export default getViteConfig(
  {
    test: {
      include: ['src/**/*.test.ts'],
      environment: 'node',
    },
  },
  { configFile: false },
)
