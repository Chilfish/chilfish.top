# 系统架构

**项目**: chilfish.top | **最后更新**: 2026-12-06

## 技术栈

| 层            | 技术                                                                                                                                                                                                                                                  |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 框架          | Astro 7（混合渲染：静态优先，按需路由显式声明）                                                                                                                                                                                                       |
| 岛屿          | React 19（TOC）；评论 / 图片灯箱 / 暗色切换为内联脚本                                                                                                                                                                                                 |
| 样式          | Tailwind v4 + coss-ui 语义 token（`src/styles/global.css`）                                                                                                                                                                                           |
| 内容          | Markdown 内容集合（blog、note）                                                                                                                                                                                                                       |
| 解析          | satteri（`@astrojs/markdown-satteri`，`src/plugins/` 自定义 mdast / hast 插件）+ Astro 内置 Shiki 双主题，见 [ADR-011](#adr-011markdown-处理器迁-satteri)                                                                                             |
| 缓存          | Astro 7 路由缓存：`cacheCloudflare()` + `routeRules`（`/music`）；`/feed` 为预渲染静态产物，缓存由 `public/_headers` 声明，见 [ADR-012](#adr-012路由缓存改用-astrocache-与-routerules)、[ADR-014](#adr-014feed-改为预渲染以绕开-workerd-的-wasi-限制) |
| 部署          | Cloudflare Workers（`wrangler.jsonc`，见 [cloudflare-migration.md](./cloudflare-migration.md)）                                                                                                                                                       |
| 包管理 / 工具 | Bun、ESLint（@antfu）、simple-git-hooks、Vitest                                                                                                                                                                                                       |
| CI            | GitHub Actions（`.github/workflows/ci.yml`），见 [ADR-013](#adr-013引入-vitest-与-ci-门禁)                                                                                                                                                            |

> 官方生态的完整取舍（用了什么、明确不用什么、为什么）见 [astro-ecosystem.md](./astro-ecosystem.md)。

## 架构总览

```
┌─ 构建期（SSG）──────────────────────────────────────────┐
│  src/content/blog|note/*.md                              │
│       │ glob loader + postSchema (zod)                   │
│       ▼                                                  │
│  Astro Content Collections ──→ getCollection()            │
│       │                                                  │
│       ▼                                                  │
│  src/plugins/  emoji(mdast) · image(hast) · link(hast)    │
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
├── constant/              # config / projects / redirects / techs / hostIcons
├── styles/                # global.css（token）+ prose.css（文章排版）
└── types/                 # 类型声明
```

## 内容系统

- `blog` 与 `note` 两个 collection，共用 `postSchema`（`src/content.config.ts`）
- frontmatter 字段见 [AGENTS.md](../../AGENTS.md)「内容 frontmatter」
- `draft: true` 的文章不进入生成结果
- 分类、分页、标签、归档均由 `src/utils/post.ts` 等工具函数从集合派生

## 渲染管线

- Markdown 由 satteri（`@astrojs/markdown-satteri`）解析，自定义插件集中在 `src/plugins/`：
  - `emoji.ts` — mdast 插件，短码转带 `aria-label` 的 emoji
  - `image.ts` — hast 插件，图片段落转 `<figure>` + 原生懒加载属性（RSS 模式保留原始 `src`）；正文图片由 Astro content layer 按 `image.domains` 优化并输出宽高
  - `link.ts` — hast 插件，外链补 `target` / `rel`，站内 `.md` 链接改写为目录形式
- `src/plugins/index.ts` 导出 `mdastPlugins` / `hastPlugins`（站点用）与 `markdownCompiler()`（RSS 用，走 `isRss` 变体）
- 代码高亮由 Astro 内置 Shiki 处理（`astro.config.mjs` 的 `syntaxHighlight` + `shikiConfig`）：
  `defaultColor: false` 只输出 `--shiki-light*` / `--shiki-dark*` 变量，背景走站点 `--code` token，
  明暗由 `prose.css` 按 `.dark` 切换；`@shikijs/transformers` 提供 diff / highlight / focus 标记

## 页面路由

| 路由                    | 文件                                          | 说明                                   |
| ----------------------- | --------------------------------------------- | -------------------------------------- |
| `/`                     | `pages/index.astro`                           | 首页（自我介绍 / Projects / Socials）  |
| `/posts/[slug]`         | `pages/posts/[slug].astro`                    | 文章详情（TOC / 评论 / 相邻）          |
| `/[type]/[...page]`     | `pages/[type]/[...page].astro`                | 分类 + 分页（blog/note 等）            |
| `/tags[/tag]/[...page]` | `pages/tags/**`                               | 标签聚合 + 分页                        |
| `/archives`             | `pages/archives.astro`                        | 归档                                   |
| `/music`                | `pages/music.astro`                           | 音乐（`fetchMusic`）                   |
| `/sponsors`             | `pages/sponsors.astro`                        | 赞助                                   |
| `/feed`                 | `pages/feed.ts`                               | RSS 订阅（最近 15 篇博客，构建期生成） |
| `/robots.txt`           | `pages/robots.txt.ts`                         | 爬虫规则 + sitemap 指引                |
| `404`                   | `pages/404.astro`                             | 404                                    |
| 重定向                  | `pages/[...all].ts` + `constant/redirects.ts` | 旧链接跳转                             |

## 渲染模式（混合）

`astro.config.mjs` 使用 `output: 'server'` + adapter 二选一（`IS_NODE=TRUE`→`@astrojs/node`；默认 `@astrojs/cloudflare`），因此**默认按需渲染**，需要静态化的路由必须显式声明 `export const prerender = true`：

| 模式        | 路由                                                                                                                                                        | 说明                                                                                      |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 预渲染      | `index`、`about`、`archives`、`tags/index`、`tags/[tag]/[...page]`、`sponsors`、`404`、`robots.txt`、`projects`、`posts/[slug]`、`[type]/[...page]`、`feed` | 内容与静态页，构建期生成静态 HTML；`/feed` 走预渲染以绕开 workerd 的 WASI 限制（ADR-014） |
| 按需（SSR） | `music`、`[...all]`                                                                                                                                         | 请求期数据 / 无限路径；缓存由 `routeRules` + `Astro.cache.set()` 声明（ADR-012）          |

> 新增纯内容页面时优先加 `prerender = true`；只有需要请求期数据（如 `fetchMusic`）或按需生成时才保持默认。
>
> Cloudflare 适配器设了 `prerenderEnvironment: 'node'`：预渲染在构建机的 Node 上执行，
> 不跑 workerd——satteri 的 WASI 产物在 workerd 下不可用（ADR-014）。
>
> 按需路由的缓存**不要**手写 `Cache-Control` 响应头：Cloudflare 上响应头不进入边缘缓存，
> 必须走 `routeRules` / `Astro.cache.set()`。验证需 build + preview，观察 `x-astro-cache`。
> 预渲染产物的缓存改用 `public/_headers`。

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
- **背景**：站点以内容为主（适合预渲染），但 `/music` 依赖请求期外部数据（`fetchMusic`），`[...all]` 是无限路径；ADR-001 的「全部构建期生成」已与实际配置不符（`/feed` 原为按需生成，后因 workerd 的 WASI 限制改为预渲染，见 [ADR-014](#adr-014feed-改为预渲染以绕开-workerd-的-wasi-限制)）
- **决策**：保留 `output: 'server'` + 平台适配器；内容路由显式 `export const prerender = true`，其余保持按需渲染
- **后果**：内容页零函数调用、加载快；按需路由缓存在路由内设置（原 Vercel 时代在 `vercel.json`，见 [ADR-010](#adr-010部署平台迁移-cloudflare-workers)）。代价是「静态」不再是默认，新增页面需明确选择渲染模式
- **备选**：全站 `output: 'static'` —— 否决，会失去 `/music` 的请求期数据

## ADR-007：RSS 作为路由文件而非工具函数

- **状态**：已接受
- **日期**：2026-09-12
- **背景**：原实现是 `src/utils/feed.ts` 中的处理器，未导出也无路由，长期静默失效
- **决策**：处理器直接落在 `src/pages/feed.ts` 并 `export const GET`；不在 `src/utils/` 中保留端点
- **后果**：路由自包含、可被构建器识别；避免 `unplugin-auto-import` 把工具目录中的导出（如 `GET`）注册为全局变量。URL 为 `/feed`；缓存由 [ADR-012](#adr-012路由缓存改用-astrocache-与-routerules)、[ADR-014](#adr-014feed-改为预渲染以绕开-workerd-的-wasi-限制) 演进为 `public/_headers`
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
  - 给上述页面补 `prerender = true`，按需路由收敛为 `music` / `feed` / `[...all]`（`/feed` 后因 workerd 的 WASI 限制也改为预渲染，见 [ADR-014](#adr-014feed-改为预渲染以绕开-workerd-的-wasi-限制)）。
  - 重定向以 `src/constant/redirects.ts` 为唯一来源，平台配置不再重复（当时 `vercel.json` 只留缓存头；现已迁 Cloudflare，缓存头下沉路由，见 [ADR-010](#adr-010部署平台迁移-cloudflare-workers)）。
  - `[...all]` 改用 `getAllPosts(true)`。
- **后果**：函数调用面从 11 条降到约 3 条；本地与生产重定向行为一致；日记旧链不再 404。
- **备选**：`output: 'static'` 全静态 —— 暂缓，需额外回归文章内相对链接。

## ADR-010：部署平台迁移 Cloudflare Workers

- **状态**：已接受（已实施，Vercel 已移除）
- **日期**：2026-12-05
- **背景**：Vercel 生产部署因 `@vercel/nft` 在旧构建缓存下的嵌套依赖（`estree-walker@2.0.2` 丢失）解析到根部 ESM-only 3.0.3 而失败，本地干净安装不可复现，属平台环境差异；且 Vercel serverless 对 ESM 支持历史包袱重。
- **决策**：`astro.config.mjs` adapter 二选一——默认 `@astrojs/cloudflare`，`IS_NODE=TRUE` 走 `@astrojs/node`。移除 `@astrojs/vercel` 与 `vercel.json`；`session: false`；缓存头下沉到 `/feed`、`/music` 路由；`wrangler.jsonc` 承载 name/assets/images/vars。CI 用 Workers Builds 连 Git（Settings → Build → Connect）。已完成真实部署实验（`chilfish-top.chilfish.workers.dev`），路由 `/`、`/feed`、`/music`、`/posts/*`、重定向、404 全部实测通过。
- **后果**：Cloudflare Workers + Workers Assets；`workerd` 运行时本地即接近生产；DNS 已在 Cloudflare，自定义域零成本；push `main` 自动部署。代价：adapter 不再支持 Pages（须 Workers）；构建期 env 需在 Workers Builds 构建变量中配置。（原先路由内手写缓存头，已由 [ADR-012](#adr-012路由缓存改用-astrocache-与-routerules) 取代。）
- **备选**：修复 Vercel（关 Build Cache / `overrides` 锁 `estree-walker`）—— 依赖解析可能复现，已弃用。详见 [cloudflare-migration.md](./cloudflare-migration.md)。

## ADR-011：Markdown 处理器迁 satteri

- **状态**：已接受（已实施）
- **日期**：2026-12-05
- **背景**：`astro.config.mjs` 原显式用 `unified()` 覆盖了 Astro 7 的默认处理器，使 remark/rehype 生态的 8 个直接依赖（含 `hast-util-select`、`emojilib` 等传递依赖）长期驻留；而 Astro 7 的默认已是 Rust 实现的 `satteri`，代码高亮早已是 Astro 内置 Shiki（`astro-expressive-code` 已移除）。unified 生态整体处于低活跃维护期。
- **决策**：删除 `unified()` override，改用 `satteri({ mdastPlugins, hastPlugins, features: { rawHtml: true } })`；`rehype-image.ts` / `rehype-link.ts` / `remark-emoji` 分别等价重写为 `src/plugins/image.ts`、`link.ts`、`emoji.ts`；RSS 的 `markdownCompiler` 改用 `markdownToHtml` 的 `isRss` 变体。
- **后果**：移除 8 个直接依赖及大部分传递依赖（约 1.2 MB）；解析走 Rust。可见变化：smart punctuation 的 `......`→`……`、`--`→`–`（涉及 16 篇，satteri 更符合中文排版）。
- **备选**：保留 unified（不迁移）—— 依赖负担与自维护成本持续；或只迁部分（例如仅图片/链接改 satteri，emoji 留 remark-emoji）—— 两套插件体系并存，收益减半。
- **详情**：[markdown-pipeline-migration.md](./markdown-pipeline-migration.md)（依赖清单、A/B 实测、实施步骤、验收清单）。

## ADR-012：路由缓存改用 Astro.cache 与 routeRules

- **状态**：已接受（已实施）
- **日期**：2026-12-05
- **背景**：`/music` 与 `/feed` 原先在路由内手写 `Cache-Control: public, max-age=86400`。在 Cloudflare Workers 上，仅设响应头**不会进入边缘缓存**——缓存命中前 Worker 仍然执行，两行代码等于空转。Astro 7 已将 `cache` / `routeRules` 转为稳定能力，Cloudflare adapter 14.x 提供 `cacheCloudflare()`。
- **决策**：
  - `astro.config.mjs` 增加 `cache.provider`：默认 `cacheCloudflare()`（写 `Cloudflare-CDN-Cache-Control` + `Cache-Tag`，启用 Workers Cache）；`IS_NODE=TRUE` 时用 `memoryCache()`。
  - 缓存策略集中在 `routeRules`：`/music` 为 `maxAge: 86400`、`swr: 3600`。
  - 路由内改用 `Astro.cache.set()` 表达该路由自身语义，删除手写响应头。
  - 同时开启 `prerenderConflictBehavior: 'error'`，把预渲染 URL 冲突从警告升级为构建失败。
  - `/feed` 原样同样处理；随后因 workerd 的 WASI 限制改为预渲染，缓存移到 `public/_headers`（[ADR-014](#adr-014feed-改为预渲染以绕开-workerd-的-wasi-限制)）。
- **后果**：缓存命中时不再执行 Worker（仅命中边缘缓存）；策略单一来源（config），路由只表达自身语义。代价：dev 下 `cache.enabled` 为 `false`，验证必须 build + preview；`memoryCache()` 仅在 node 单进程内有效，本地多实例不共享。
- **备选**：保留响应头 —— 在 Cloudflare 上无实际缓存效果，已弃用；改用 Workers 原生 `caches.default` —— 与 Astro 路由缓存重复，且需自行处理 `routes` / 失效。

## ADR-013：引入 Vitest 与 CI 门禁

- **状态**：已接受（已实施）
- **日期**：2026-12-05
- **背景**：项目长期只有「能编译」这一层保证（`check` / `lint` / `build`），`src/utils/` 与 `src/plugins/` 的纯逻辑无回归保护；仓库也没有任何 CI，PR 阶段没有任何自动校验，只有 Cloudflare Workers Builds 在合并后部署。
- **决策**：
  - 引入 Vitest，`vitest.config.ts` 用官方 `getViteConfig()` 继承 `astro.config.mjs` 的 alias 与 Vite 配置。
  - 测试范围收敛为纯函数与解析管线：`src/utils/*.test.ts`、`src/plugins/index.test.ts`；不做组件快照与 E2E。
  - `package.json` 增加 `test` / `test:watch`；`simple-git-hooks` 增加 `pre-push`（`check` + `test`）。
  - 新增 `.github/workflows/ci.yml`：push `main` 与所有 PR 上跑 lint / check / test / build。
- **后果**：逻辑改动有回归网；PR 阶段即可发现问题。代价：每次推送多一轮本地检查与 CI 时长；新逻辑需同步补测试。
- **备选**：只上 CI 不本地加 pre-push —— 反馈链条变长，本地能挡的问题拖到远端；只做组件测试 —— 当前页面以静态内容为主，收益不足以承担维护成本。

## ADR-014：`/feed` 改为预渲染以绕开 workerd 的 WASI 限制

- **状态**：已接受（已实施）
- **日期**：2026-12-06
- **背景**：satteri 迁移（ADR-011）后 `/feed` 在 workerd 运行时 500，报 `The WASI method is not implemented`。上游确认 napi-rs 的 WASI 产物依赖 threaded 构建（shared memory + Worker），workerd 不支持，运行期无解。`/feed` 是唯一在请求期调用 `markdownCompiler()` 的路由，因此只有它命中该限制。
- **决策**：
  - `src/pages/feed.ts` 加 `export const prerender = true`：RSS 在构建期由 Node 生成静态文件，运行时不再加载 satteri 的 WASI 绑定。
  - Cloudflare adapter 设 `prerenderEnvironment: 'node'`：预渲染在构建机 Node 上跑，否则预渲染仍走 workerd 并报同一错误。
  - 从 `routeRules` 与路由内移除 `/feed` 缓存声明，改用 `public/_headers`（`max-age=86400`）；顺手把 `/_astro/*` 的 immutable 也集中到该文件。
  - `deploy` 脚本显式 `IS_NODE=FALSE`。原脚本继承外部环境变量，`IS_NODE=TRUE` 时构建产出 node 适配器、不生成 `dist/server/wrangler.json`，`wrangler deploy` 报配置路径不存在。
- **后果**：`/feed` 变成构建期产物，与构建次数同步更新，不再受请求期工具链限制；部署脚本行为与外部 shell 环境解耦。代价：新增文章后需重新构建才进 RSS（与站点本就一致）；`prerenderEnvironment: 'node'` 让所有预渲染页在 Node 执行，若将来需要 workerd 专属 API 要单独处理。
- **备选**：`/feed` 单独保留 unified 链路 —— 需长期维护两套解析器，且与 ADR-011 删除依赖的方向冲突；升级 Cloudflare/workerd 等上游支持 threaded WASI —— 不受本站控制，不可作为方案。
