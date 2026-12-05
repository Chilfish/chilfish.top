# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Adopt Float documentation structure (`docs/`) and AI collaboration guide (`AGENTS.md`)
- RSS 订阅端点 `/feed`（`src/pages/feed.ts`），输出最近 15 篇博客
- 首条正式事后分析 `docs/postmortem/001-silent-failure.md`
- Astro 官方生态盘点文档 `docs/planning/astro-ecosystem.md`（能力矩阵、取舍、升级清单）
- Vitest 测试：`src/utils/*.test.ts`、`src/plugins/index.test.ts`（`vitest.config.ts` 走 `getViteConfig()`）
- GitHub Actions CI（`.github/workflows/ci.yml`）：lint / check / test / build
- Astro 7 路由缓存：`cache.provider` + `routeRules`，见 ADR-012
- `prerenderConflictBehavior: 'error'`
- 正文行内链接 `@utility link`（`src/styles/global.css`），`class="link"` 与 `article a` 同一套视觉
- 静态缓存规则 `public/_headers`：`/feed`（`max-age=86400`）与 `/_astro/*`（`immutable`）
- `src/constant/redirects.test.ts`：校验重定向键值格式；测试总数 24

### Changed

- `/music` 缓存由手写 `Cache-Control` 改为 `Astro.cache.set()`（Cloudflare 上原写法不进入边缘缓存）
- `/feed` 改为 `prerender = true`，缓存由 `public/_headers` 声明；cloudflare adapter 设 `prerenderEnvironment: 'node'`，见 ADR-014
- `deploy` 脚本显式 `IS_NODE=FALSE`，避免外部环境变量让构建走 node 适配器、`wrangler deploy` 找不到配置
- 代码高亮 `astro-expressive-code` → Astro 内置 Shiki，`defaultColor: false` 双主题变量，配色由 `prose.css` 按 `.dark` 切换
- 首页改为存档与日常入口（微博 / X 入口、可点 `now` 条目）；About 页补「项目 / 邦多利 / 现地」与「存档到现在」
- `simple-git-hooks` 增加 `pre-push`（`astro check` + `vitest`）
- 环境变量类型统一由 `env.schema` 生成，移除 `src/env.d.ts` 手写声明

### Fixed

- 深色模式代码块配色失效（Shiki 浅色主题内联样式压过 `.dark`，且 `--shiki-dark-bg` 刷到每个 token 上）
- About 页「写作始于」取排序末位（排序键为 `modifiedDate ?? date`），改为按 `date` 取最小值
- SEO：文章页 `article:published_time` / `article:modified_time` 改为 ISO 时间；无 `date` 的列表、标签、归档页不再输出 `article:*`（原为 `Invalid Date`）
- RSS：文章链接由 `/blog/<slug>/` 修正为 `/posts/<slug>/`；`excludes` tag 过滤改为排除命中任一 tag 的文章
- 移除 `src/pages/[type]/[...page].astro` 中遗留的调试 `Astro.redirect()` 与 `console.log`（在预渲染下被静默忽略）
- 修复 `rehype-image.ts` 残留引用已移除的 `localImgHost` 导致的构建失败（`MISSING_EXPORT`）

### Removed

- `src/plugins/read-time.ts`、`src/utils/post.ts` 的 `getWords()`，以及 `PostMeta.astro` / `archives.astro` 中的注释代码块（阅读时长与字数统计从未启用）
- 全仓零引用的 `src/components/post/LatestBlogs.astro`
- 空壳端点 `src/pages/api/endpoint.ts`
- `src/utils/feed.ts`（内容迁移为路由 `src/pages/feed.ts`，避免工具目录被自动导入为全局 `GET`）
- `src/constant/config.ts` 的 `isDev` / `localImgHost` 及 `rehype-image.ts` 的本地图片源替换分支（图床固定为远程地址）
- `src/constant/index.ts` 末尾的调试 `console.log(total)`
- `astro-expressive-code` 及其配置（改由 Astro 内置 Shiki 提供高亮）
- `/feed` 的 `routeRules` 与路由内 `context.cache.set()`（预渲染后由 `_headers` 声明）
