# Astro 生态盘点与选型

**项目**: chilfish.top | **最后更新**: 2026-12-06

> 目标：说清楚「哪些官方能力已经在用」「哪些明确不用以及为什么」「升级时该看哪些地方」，
> 避免每次升级重新调研一遍，也避免凭印象引依赖。

## 1. 官方生态能力矩阵

Astro 官方分三类：**renderer**（UI 框架）、**adapter**（部署目标）、**其他 integration**。
本项目的取舍如下。

| 能力                                       | 状态       | 位置 / 说明                                                                                                                                                                |
| ------------------------------------------ | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@astrojs/react`                           | 使用       | TOC 唯一 island；其余交互为内联 script                                                                                                                                     |
| `@astrojs/cloudflare`                      | 使用       | 生产 adapter（默认）                                                                                                                                                       |
| `@astrojs/node`                            | 使用       | `IS_NODE=TRUE` 时替代，用于本地/自托管验证                                                                                                                                 |
| `@astrojs/sitemap`                         | 使用       | 构建期生成 `sitemap-index.xml`                                                                                                                                             |
| `@astrojs/rss`                             | 使用       | `/feed` 端点（`src/pages/feed.ts`），**预渲染**为静态 XML，见 ADR-014                                                                                                      |
| `@astrojs/markdown-satteri`                | 使用       | Astro 7 默认 Markdown 处理器，见 ADR-011                                                                                                                                   |
| Astro 内置 Shiki（`syntaxHighlight`）      | 使用       | `defaultColor: false` 双主题变量，配色在 `prose.css` 按 `.dark` 切换                                                                                                       |
| `@astrojs/check`                           | 使用       | `bun run check`                                                                                                                                                            |
| Cloudflare 路由缓存（`cacheCloudflare()`） | 使用       | `astro.config.mjs` 的 `cache` + `routeRules`，见 ADR-012                                                                                                                   |
| `@astrojs/mdx`                             | **不用**   | 文章为纯 Markdown，无组件嵌入需求；引入会新增一条编译期管线                                                                                                                |
| `@astrojs/markdoc`                         | **不用**   | 同上，且与内容集合 schema（zod）职责重叠                                                                                                                                   |
| `@astrojs/partytown`                       | **不用**   | 无第三方脚本需移出主线程                                                                                                                                                   |
| `@astrojs/vue` / `svelte` / `solid-js`     | **不用**   | ADR-008 已收敛到单一 UI 框架（React），多框架并存会放大水合边界与依赖                                                                                                      |
| `astro:actions`                            | **不用**   | 站点无自建表单；giscus 是外部 iframe，不经过服务端                                                                                                                         |
| `astro:middleware`                         | **不用**   | 无鉴权 / A/B / 统一改写需求                                                                                                                                                |
| `sessions`（`session: false`）             | **不用**   | 无用户态；关闭后 adapter 不再 provision KV，Worker 包体更小                                                                                                                |
| `security.csp`                             | **不用**   | 官方明确与 `<ClientRouter />` 不兼容（见 §4），启用需先改导航架构                                                                                                          |
| `astro:assets`（`<Image>` / `<Picture>`）  | **不用**   | 组件图片来自远程图床，自定义 `components/common/Image.astro` 负责原生懒加载与骨架；Markdown 正文图片仍由 Astro content layer 按 `image.domains` 优化输出静态 `_astro` 资源 |
| `fonts`（`astro@6+` 内置字体 API）         | **不用**   | 现用 `@fontsource-variable/*` 自托管，与内置 API 等价且不绑定 provider                                                                                                     |
| `astro:env`                                | 使用       | `astro.config.mjs` 的 `env.schema` 校验 `NCM_API` / `NCM_UID`                                                                                                              |
| `ClientRouter`（视图过渡）                 | 使用       | `components/common/Head.astro`                                                                                                                                             |
| `prefetch`                                 | 使用       | `prefetch: true`；ClientRouter 下默认 `prefetchAll`                                                                                                                        |
| Server islands（`server:defer`）           | **待评估** | `/music` 可拆成「预渲染外壳 + 延迟岛屿」，见 backlog E2                                                                                                                    |
| `live content collections`                 | **不用**   | 无请求期内容源需求；`/music` 数据不走内容集合                                                                                                                              |

## 2. 路由缓存（Astro 7 稳定）

Astro 7 把 `cache` / `routeRules` 从实验转正，提供与平台无关的缓存 API。

**问题背景**：此前 `/music` 与 `/feed` 在路由内手写 `Cache-Control: public, max-age=86400`。
在 Cloudflare Workers 上，仅设响应头**不会进入边缘缓存**——缓存命中前函数照样执行，
这两行等于空转。

**当前做法**（ADR-012 / ADR-014）：

- `astro.config.mjs` 配置 `cache.provider`：Cloudflare 用 `cacheCloudflare()`（写
  `Cloudflare-CDN-Cache-Control` + `Cache-Tag`，启用 Workers Cache）；`IS_NODE` 时用
  `memoryCache()`。
- `routeRules` 集中声明按需路由的策略（现只剩 `/music`），路由内用 `Astro.cache.set()`
  表达路由自身语义。二者会合并（标量后者覆盖，`tags` 累加）。
- `/feed` 已改为预渲染（ADR-014），缓存不再走 `routeRules`，改由 `public/_headers`
  声明 `max-age=86400`；`/_astro/*` 的 immutable 同样集中在该文件。
- `cache.enabled` 在 dev 下为 `false`，`set()` 是空操作；**要验证缓存必须 build + preview**。

**实测口径**：按需路由用 `curl -D -` 看 `x-astro-cache: MISS` / `HIT`，第二次请求应为 `HIT`；
预渲染产物直接看响应头 `Cache-Control`（`_headers` 生成）。

## 3. 测试

`vitest.config.ts` 用官方推荐的 `getViteConfig()`，自动继承 `astro.config.mjs` 的
alias（`~`、`@cp`）与 Vite 配置，无需重复声明。

- 分层：`src/utils/*.test.ts`（纯函数）、`src/plugins/index.test.ts`（管线端到端）、
  `src/constant/redirects.test.ts`（常量格式）；共 24 条
- satteri 在 Node 下可直接运行，插件测试无需 mock，直接断言输出 HTML 片段
- 不做：组件快照、E2E。当前页面以静态内容为主，收益不足以承担维护成本

## 4. 已知限制：CSP 与 ClientRouter 互斥

`security.csp`（astro@6+）的官方限制明确写着：**不支持 Astro 的 `<ClientRouter />`**。

- 现状：项目用 `<ClientRouter />`（`Head.astro`），因此**不能**开启 CSP。
- 若要 CSP：需迁移到浏览器原生跨文档 View Transition API，再移除 ClientRouter。
  这是导航架构级改动，不是「顺手补漏」。
- 另有两项限制：Shiki（当前代码高亮实现）内联样式与 Astro CSP 不兼容；
  外部脚本需自行提供 hash。
- 记录为待评估项（backlog E1），当前不实施。

## 5. 升级检查清单

执行 `bunx @astrojs/upgrade` 或手改版本后，按序核对：

1. **major 升级先读迁移指南**（`docs.astro.build/en/guides/upgrade-to/vN/`）：
   v7 的坑集中在 Rust 编译器（未闭合标签直接报错、不再自动纠正非法嵌套）、
   `compressHTML: 'jsx'` 默认值、`src/fetch.ts` 为保留文件名。
2. `bun run check`：内容 schema + 类型。
3. `bun run test`：工具函数与解析管线回归。
4. `bun run build`：注意 `prerenderConflictBehavior: 'error'` 会把 URL 冲突变成失败。
5. **实际请求一次**按需路由：`/music`、重定向、404（PM 001）；`/feed` 为预渲染产物，检查
   `dist/client/feed` 存在且为 XML。
6. 缓存相关改动：按需路由确认 `x-astro-cache` 仍为 `MISS` → `HIT`；`/feed` 确认 `_headers` 生效。
7. 更新本文件的矩阵与 [architecture.md](./architecture.md) 的技术栈表。

> Cloudflare adapter 大版本常有行为变更（如 v13/astro 6 起 dev 走 `workerd`、
> `imageService` 默认改 `cloudflare-binding`、Pages 支持移除），升级 adapter 时以
> 官方 integration 文档为准。本项目设了 `prerenderEnvironment: 'node'`（ADR-014），
> 升级时确认该选项仍然有效，否则预渲染会退回 workerd 并触发 satteri 的 WASI 报错。

## 6. 相关决策

- [ADR-008](./architecture.md#adr-008react-19--tailwind-v4--coss-ui-重构)：UI 框架与样式收敛
- [ADR-010](./architecture.md#adr-010部署平台迁移-cloudflare-workers)：部署平台
- [ADR-011](./architecture.md#adr-011markdown-处理器迁-satteri)：Markdown 处理器
- [ADR-012](./architecture.md#adr-012路由缓存改用-astrocache-与-routerules)：路由缓存
- [ADR-013](./architecture.md#adr-013引入-vitest-与-ci-门禁)：测试与 CI 门禁
- [ADR-014](./architecture.md#adr-014feed-改为预渲染以绕开-workerd-的-wasi-限制)：`/feed` 预渲染与 workerd 限制
