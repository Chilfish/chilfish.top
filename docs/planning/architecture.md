# 系统架构

**项目**: chilfish.top | **最后更新**: 2026-08-09

## 技术栈

| 层            | 技术                                                          |
| ------------- | ------------------------------------------------------------- |
| 框架          | Astro 7（混合渲染：静态优先，按需路由显式声明）               |
| 岛屿          | React 19（TOC）；评论 / 图片灯箱 / 暗色切换为内联脚本         |
| 样式          | Tailwind v4 + coss-ui 语义 token（`src/styles/global.css`）   |
| 内容          | Markdown 内容集合（blog、note）                               |
| 解析          | remark / rehype 管线（`src/plugins/`）+ astro-expressive-code |
| 部署          | Vercel（`vercel.json`）                                       |
| 包管理 / 工具 | Bun、ESLint（@antfu）、simple-git-hooks                       |

## 架构总览

```
┌─ 构建期（SSG）──────────────────────────────────────────┐
│  src/content/blog|note/*.md                              │
│       │ glob loader + postSchema (zod)                   │
│       ▼                                                  │
│  Astro Content Collections ──→ getCollection()            │
│       │                                                  │
│       ▼                                                  │
│  src/plugins/  markdownParse · rehype-image ·             │
│                 rehype-link                                │
│       │                                                  │
│       ▼                                                  │
│  src/pages/*.astro（index / posts/[slug] / [type]/[page]  │
│                / tags / archives / music / sponsors / 404 │
│                / [...all] 重定向 / robots.txt）            │
│       │                                                  │
│       ▼                                                  │
│  静态 HTML + CSS（Tailwind v4 扫描产物）                  │
└──────────────────────────────────────────────────────────┘
        │ 客户端交互
        ▼
┌─ 浏览器 ──────────────────────────────┐
│  .astro 静态组件 + .tsx island（TOC）  │
│  giscus 评论 / 图片灯箱 / DarkToggle   │
│  均为 .astro 内联脚本，无额外水合边界   │
└───────────────────────────────────────┘
```

## 关键目录

```
src/
├── content.config.ts      # blog/note collection + postSchema（zod）
├── content/
│   ├── blog/              # 博客（含 dev-log/、diary/、tips/）
│   └── note/              # 笔记
├── pages/                 # 路由（静态生成，[type]/[...page] 分页）
├── layouts/               # Layout / BlogListLayout / PostDetails
├── components/            # common/、post/、music/、ui/（coss-ui）
├── lib/                   # cn() 类名合并
├── plugins/               # Markdown 解析/增强管线
├── utils/                 # post / date / fetchMusic
├── constant/              # config / redirects / techs / hostIcons / zodTypes
├── styles/                # global.css（token）+ prose.css（文章排版）
└── types/                 # 类型声明
```

## 内容系统

- `blog` 与 `note` 两个 collection，共用 `postSchema`（`src/content.config.ts`）
- frontmatter 字段见 [AGENTS.md](../../AGENTS.md)「内容 frontmatter」
- `draft: true` 的文章不进入生成结果
- 分类、分页、标签、归档均由 `src/utils/post.ts` 等工具函数从集合派生

## 渲染管线

- Markdown 增强集中在 `src/plugins/`：
  - `markdownParse.ts` — Markdown 解析
  - `rehype-image.ts` / `rehype-link.ts` — 图片/链接增强
- 代码高亮由 `astro-expressive-code` 处理（`astro.config.mjs`）

## 页面路由

| 路由                    | 文件                                          | 说明                                  |
| ----------------------- | --------------------------------------------- | ------------------------------------- |
| `/`                     | `pages/index.astro`                           | 首页（自我介绍 / Projects / Socials） |
| `/posts/[slug]`         | `pages/posts/[slug].astro`                    | 文章详情（TOC / 评论 / 相邻）         |
| `/[type]/[...page]`     | `pages/[type]/[...page].astro`                | 分类 + 分页（blog/note 等）           |
| `/tags[/tag]/[...page]` | `pages/tags/**`                               | 标签聚合 + 分页                       |
| `/archives`             | `pages/archives.astro`                        | 归档                                  |
| `/music`                | `pages/music.astro`                           | 音乐（`fetchMusic`）                  |
| `/sponsors`             | `pages/sponsors.astro`                        | 赞助                                  |
| `/feed`                 | `pages/feed.ts`                               | RSS 订阅（最近 15 篇博客）            |
| `/robots.txt`           | `pages/robots.txt.ts`                         | 爬虫规则 + sitemap 指引               |
| `404`                   | `pages/404.astro`                             | 404                                   |
| 重定向                  | `pages/[...all].ts` + `constant/redirects.ts` | 旧链接跳转                            |

## 渲染模式（混合）

`astro.config.mjs` 使用 `output: 'server'` + `@astrojs/vercel`（本地 `IS_NODE=TRUE` 时切 `@astrojs/node`），因此**默认按需渲染**，需要静态化的路由必须显式声明 `export const prerender = true`：

| 模式        | 路由                                                                                                                                       | 说明                                                                             |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| 预渲染      | `index`、`archives`、`tags/index`、`tags/[tag]/[...page]`、`sponsors`、`404`、`robots.txt`、`projects`、`posts/[slug]`、`[type]/[...page]` | 内容与静态页，构建期生成静态 HTML                                                |
| 按需（SSR） | `music`、`feed`、`[...all]`                                                                                                                | 请求期数据 / 正确 MIME / 无限路径；`/music`、`/feed` 在 `vercel.json` 配置缓存头 |

> 新增纯内容页面时优先加 `prerender = true`；只有需要请求期数据（如 `fetchMusic`）或按需生成时才保持默认。

## ADR 记录

架构决策以 ADR 形式追加到本文档末尾。格式：

```markdown
## ADR-XXX：<决策标题>

- **状态**：已接受 / 提议 / 弃用
- **日期**：YYYY-MM-DD
- **背景**：为什么需要决策
- **决策**：选了什么
- **后果**：影响与代价
- **备选**：考虑过的其他方案（及否决理由）
```

### 既有决策（代码可观测，补录为 ADR）

## ADR-001：纯静态生成（SSG），无客户端路由

- **状态**：已修订（渲染方式见 [ADR-006](#adr-006混合渲染静态优先按需路由显式声明)）
- **背景**：个人网站以内容展示为主，无复杂状态/登录
- **决策**：Astro SSG，所有页面构建期生成静态 HTML；不引入 react-router 等客户端路由，导航用 `<a>`
- **后果**：部署简单、加载快、SEO 友好；交互只能以 island 形式嵌入

## ADR-002：交互组件用 React island，静态组件用 .astro

- **状态**：已修订（原为 Vue island，见 [ADR-008](#adr-008react-19--tailwind-v4--coss-ui-重构)）
- **背景**：少量交互（TOC 滚动）需要客户端 JS
- **决策**：交互逻辑收敛在 `.tsx` island；静态展示用 `.astro`；评论 / 灯箱 / 暗色切换用 `.astro` 内联脚本
- **后果**：交互与展示边界清晰，但需避免 `.astro` 中塞交互逻辑（见 code-style 禁止事项）

## ADR-003：内容 schema 统一（blog / note 共用 postSchema）

- **背景**：博客与笔记都是 Markdown 文章，字段高度重合
- **决策**：`blog` / `note` 共用 `postSchema`（title/date 必填，draft/tags 等默认值）
- **后果**：新增字段一处修改两集合生效；类型由 `z.infer` 导出，页面消费类型安全

## ADR-004：样式用 Tailwind v4 工具类 + 语义 token

- **状态**：已修订（原为 UnoCSS + SCSS，见 [ADR-008](#adr-008react-19--tailwind-v4--coss-ui-重构)）
- **背景**：需要原子类快速布局 + 全局/复杂样式
- **决策**：布局/原子样式用 Tailwind v4；颜色用 `src/styles/global.css` 的语义 token（`background` / `foreground` / `primary` / `border` 等），禁硬编码
- **后果**：样式统一收敛，构建期由 Tailwind 扫描生成最终 CSS；dark mode 由 token 切换

## ADR-005：内容管线插件化（src/plugins/）

- **背景**：Markdown 增强逻辑（图片/链接）需要可复用、可测试
- **决策**：解析/增强逻辑集中在 `src/plugins/`，页面组件不散落一次性解析代码
- **后果**：增强规则单一来源；新增转换先插件化再接入

## ADR-006：混合渲染（静态优先，按需路由显式声明）

- **状态**：已接受
- **日期**：2026-09-12
- **背景**：站点以内容为主（适合预渲染），但 `/music` 依赖请求期外部数据（`fetchMusic`），`/feed`、`robots.txt` 也需要按需生成；ADR-001 的「全部构建期生成」已与实际配置不符
- **决策**：保留 `output: 'server'` + 平台适配器；内容路由显式 `export const prerender = true`，其余保持按需渲染
- **后果**：内容页零函数调用、加载快；按需路由可在 `vercel.json` 配缓存头缓解成本。代价是「静态」不再是默认，新增页面需明确选择渲染模式
- **备选**：全站 `output: 'static'` —— 否决，会失去 `/music` 的请求期数据与 `/feed` 的按需生成

## ADR-007：RSS 作为路由文件而非工具函数

- **状态**：已接受
- **日期**：2026-09-12
- **背景**：原实现是 `src/utils/feed.ts` 中的处理器，未导出也无路由，长期静默失效
- **决策**：处理器直接落在 `src/pages/feed.ts` 并 `export const GET`；不在 `src/utils/` 中保留端点
- **后果**：路由自包含、可被构建器识别；避免 `unplugin-auto-import` 把工具目录中的导出（如 `GET`）注册为全局变量。URL 为 `/feed`，与 `vercel.json` 缓存头一致
- **备选**：`src/pages/rss.xml.ts` —— 否决，URL 与既有订阅地址 `/feed` 不一致

## ADR-008：React 19 + Tailwind v4 + coss-ui 重构

- **状态**：已接受
- **日期**：2026-12-05
- **背景**：Vue island 只用于 3 个小交互（153 行），但引入了 Vue / @vueuse / naive-ui / @giscus/vue 一整套依赖；UnoCSS 的 `@apply:` 冒号写法依赖容错生效，且 `presetAttributify` / `transformerVariantGroup` 无现代化等价物。React 生态更丰富，且可复用 coss-ui 设计体系。
- **决策**：
  - Vue → React 19（`@astrojs/react`），删除全部 Vue 依赖。
  - UnoCSS + SCSS → Tailwind v4（`@tailwindcss/vite`），采用 coss 语义 token（`src/styles/global.css`）。
  - 按需引入 coss-ui 组件（Card / Alert / Empty）到 `src/components/ui/`，`cn()` 放 `src/lib/utils.ts`。
  - TOC 重写为 React + IntersectionObserver；评论改 giscus 内联 script；图片灯箱改原生 `<dialog>`；暗色切换与进度条改内联 script。
  - 删除 `unplugin-auto-import`，全部显式 import。
- **后果**：依赖树显著缩小（移除 vue / naive-ui / unocss / mdx / nprogress / sass 等）；样式统一到语义 token；交互 island 只剩 TOC 一个。
- **备选**：保留 UnoCSS 只换框架 —— 否决，无法复用 coss 组件，且长期维护两套样式体系。

## ADR-009：静态化收敛与重定向单一来源

- **状态**：已接受
- **日期**：2026-12-05
- **背景**：`index`、`archives`、`tags/index`、`sponsors`、`404`、`robots.txt` 数据均构建期可得却走 SSR；社交短链在 `vercel.json` 与 `redirects.ts` 各存一份且不一致；`[...all]` 用 `getAllPosts()` 漏掉 diary 旧链。
- **决策**：
  - 给上述页面补 `prerender = true`，按需路由收敛为 `music` / `feed` / `[...all]`。
  - 重定向以 `src/constant/redirects.ts` 为唯一来源，`vercel.json` 只保留缓存头。
  - `[...all]` 改用 `getAllPosts(true)`。
- **后果**：函数调用面从 11 条降到约 3 条；本地与生产重定向行为一致；日记旧链不再 404。
- **备选**：`output: 'static'` 全静态 —— 暂缓，需额外回归文章内相对链接。
