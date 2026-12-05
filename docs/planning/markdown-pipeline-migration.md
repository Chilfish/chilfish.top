# Markdown 管线调研与迁移计划：remark/rehype → satteri

**状态**: 已实施（R1 / R1b 的运行时风险已由 [ADR-014](./architecture.md#adr-014feed-改为预渲染以绕开-workerd-的-wasi-限制) 处理）
**日期**: 2026-12-05（2026-12-06 补记结论）

> **实施后记**：迁移落地时 `astro-expressive-code` 一并移除，代码高亮改由 Astro 内置 Shiki
> 处理（`defaultColor: false` 双主题变量，配色在 `prose.css`）。下文提到 expressive-code
> 的位置属当时的调研前提，现状见 [architecture.md](./architecture.md) 的「渲染管线」。

**相关**: [architecture.md](./architecture.md) · [backlog.md](./backlog.md)

## 1. 背景

`astro.config.mjs` 里显式写了：

```js
import { unified } from '@astrojs/markdown-remark'
markdown: { processor: unified({ remarkPlugins, rehypePlugins }) }
```

这一行把 Astro 7 的**默认** Markdown 处理器替换回了旧的 unified（remark/rehype）JS 管线，并因此常驻 8 个直接依赖 + 一串传递依赖。

关键事实：**Astro 7 的默认处理器已经是 `satteri`**（`@astrojs/markdown-satteri`，Rust/NAPI 实现），由 `astro` 自身依赖，源码见 `node_modules/astro/dist/core/config/schemas/base.js`：

```js
processor: z.…default(() => satteri())
```

`astro-expressive-code` 也原生支持两条路径（`isSatteriProcessor` / `isUnifiedProcessor` 分别注册插件）。也就是说：

> 我们不是要迁移到一个全新的第三方替代品，而是**删掉这个 override，回到 Astro 自带的默认管线**，再把现有的图片/链接/emoji 增强用 satteri 插件等价重写。

## 2. 依赖现状

`package.json` 中与 Markdown 解析相关的直接依赖：`@astrojs/markdown-remark` 在 `dependencies`，其余 7 个在 `devDependencies`。

| 包                         | 用途                  | 安装体积 (`du -sk`) |
| -------------------------- | --------------------- | ------------------- |
| `@astrojs/markdown-remark` | 提供 `unified()` 工厂 | 264 KB              |
| `unified`                  | 处理器运行时          | 159 KB              |
| `remark-parse`             | Markdown → mdast      | 26 KB               |
| `remark-rehype`            | mdast → hast          | 75 KB               |
| `rehype-raw`               | 解析 raw HTML         | 18 KB               |
| `rehype-rewrite`           | 遍历改写 hast         | 35 KB               |
| `rehype-stringify`         | hast → HTML           | 25 KB               |
| `remark-emoji`             | emoji 短代码          | 23 KB               |

传递依赖中较重的：`hast-util-select` 186 KB（`rehype-rewrite` 间接引入）、`emojilib` 328 KB + `node-emoji` 78 KB + `emoticon` 25 KB + `mdast-util-find-and-replace` 40 KB（`remark-emoji` 间接引入）。

合计：**8 个直接依赖，含传递依赖约 1.2 MB 安装体积**。迁移后归零（仅需显式声明 `@astrojs/markdown-satteri`）。

### 生态维护状态（npm 最近发布时间）

| 包               | 最近发布   | 备注                     |
| ---------------- | ---------- | ------------------------ |
| `satteri`        | 2026-11-07 | 活跃维护，Rust 实现      |
| `rehype-rewrite` | 2025-12-12 | 单人小库                 |
| `remark-emoji`   | 2025-08-31 | 可用                     |
| `remark-rehype`  | 2025-04-02 | 稳定但少更新             |
| `remark-gfm`     | 2025-02-10 | 稳定                     |
| `remark-parse`   | 2023-11-20 | 解析器功能已稳定，久未变 |
| `rehype-raw`     | 2023-11-20 | 同上                     |
| `unified`        | 2024-06-19 | 稳定                     |

结论：unified 生态并非「死亡」，但确实进入**低活跃维护期**；而 Astro 官方自己已经转向 satteri。跟着框架默认走能减少自维护成本，并拿到 Rust 解析器的性能收益（satteri 文档：不启用位置追踪时解析约快 15%；本项迁移不改变输出语义，属顺带收益，不作为主要动机）。

## 3. 现有管线做了什么

`src/plugins/`：

- `index.ts`
  - `remarkPlugins = [[remarkEmoji, { accessible: true }]]`
  - `rehypePlugins = [rehypeRaw, [rehypeRewrite, rehypeRewriteOptions({ isRss: false })]]`
  - `markdownCompiler(markdown)`：RSS 用，独立一条链（`remarkParse → remarkEmoji → remarkRehype → rehypeRaw → rehypeRewrite(isRss) → rehypeStringify`）
- `markdownParse.ts`：`rehypeRewrite` 的 `rewrite` 回调，逐个 element 处理：
  - `rehypeImage`：把「仅含一张图」的 `<p><img></p>` 改成 `<figure><img><figcaption>alt</figcaption></figure>`，图片加 `decoding=async`、`loading=lazy`、`referrerpolicy=same-origin`，并把 `src` 换成 `/placeholder.webp`、原地址存 `data-src`（懒加载占位图方案，配合 `src/components/common/Image.astro` 的 IntersectionObserver）。RSS 模式下则保留原始 `src`、不换占位图。
  - `rehypeLink`：外链（`http` / `//` 开头）加 `target=_blank` + `rel=noopener nofollow`。
  - 站内链接：`href` 末尾 `.md` 去掉换成 `/`。
- `rehype-image.ts` / `rehype-link.ts`：上面两段逻辑的实现（纯 hast 操作）。

另外 Astro 默认会在管线末尾追加：`rehype-images`（给命中 `image.domains` 的图片打 `__ASTRO_IMAGE_` 标记）、`rehype-heading-ids`（生成 TOC 锚点）。

## 4. satteri 能力对照

`@astrojs/markdown-satteri` 暴露 `satteri({ mdastPlugins, hastPlugins, features })`，`satteri` 包暴露 `defineMdastPlugin` / `defineHastPlugin`。插件形态与 remark/rehype 类似（mdast/hast 节点 + `ctx` 变更 API）。

需要的功能全部覆盖，对应关系：

| 现有能力                                         | satteri 方案                                                         |
| ------------------------------------------------ | -------------------------------------------------------------------- |
| `rehype-raw`                                     | `features: { rawHtml: true }`                                        |
| `rehype-rewrite` + 手写 hast 逻辑                | 自定义 `hastPlugins`（`element` visitor，`filter` + `ctx.setField`） |
| `remark-emoji`（`text` 节点替换 + `aria-label`） | 自定义 `mdastPlugins`（`text` visitor，`ctx.replaceNode`）           |
| `rehype-stringify`（RSS 序列化）                 | `markdownToHtml(content, opts).html`                                 |
| 图片 `figure` / 占位图                           | hast plugin 等价实现                                                 |
| 外链 / `.md` 重写                                | hast plugin 等价实现                                                 |
| 标题锚点 + TOC 数据                              | Astro 内置 `createHeadingIdsPlugin`（默认启用）                      |
| 代码高亮                                         | `astro-expressive-code` 自动走 satteri 分支                          |

可选功能（当前内容**未使用**，默认关闭，按需开启）：`math`、`directive`、`superscript`/`subscript`、`wikilinks`、`definitionList`、`attributes`。注意 **GFM（含表格、任务列表、删除线、脚注）默认开启**，无需配置。

内容实测：无 `{#id}` 标题属性、无 `:::` 指令、无脚注、无 `$$` 数学公式；有 GFM 表格/任务列表/删除线；代码块 fence 仅有 1 处带 meta（````kotlin {3,10}`），两条管线输出一致（meta 由 expressive-code 消费）。

## 5. 实测 A/B 对比（已验证）

用 Astro 的两个 processor 工厂（`createMarkdownProcessor` vs `createSatteriMarkdownProcessor`），对 `src/content` 全部 **42 篇** Markdown 跑等价管线（含 emoji / figure / 外链重写），再做归一化比较。

归一化项（均为语义等价的序列化差异）：

- 字符实体：旧 `&#x3C;` vs 新 `&lt;`
- 空元素：旧 `<img />` vs 新 `<img>`
- 可选闭合标签：旧 `omitOptionalTags` 省略 `</p>`/`</li>` 等

结果：

- **26 篇逐字节一致**
- **16 篇差异仅在 smart punctuation**：
  - 旧 `remark-smartypants`：`......`（6 点）→ `…`（**一个**省略号），`--` → `—`（em dash），`---` 原样
  - satteri：`......` → `……`（**两个**省略号，符合中文排版），`--` → `–`（en dash），`---` → `—`
  - 属纯排版差异，satteri 更符合中文习惯。若要逐字节一致可设 `features: { smartPunctuation: { dashes: false, ellipses: false } }` 或 `smartPunctuation: false`。
- **标题 slug 完全一致**（同一套 `github-slugger`）：TOC 锚点不会断。
- **raw HTML 一致**：`<br />`、`<div class="tableBox">`、`<figure><embed>`、Twitter blockquote 等输出相同。
- **外链 / `.md` 重写一致**。
- **图片 `figure` + 占位图 + figcaption 一致**。

其他已验证：

- 表格对齐：旧 `align="left"` vs 新 `style="text-align: left"`，浏览器渲染等价（项目 CSS 不依赖 `align` 属性）。
- emoji：自定义 mdast 插件输出 `<span role="img" aria-label="white check mark emoji">✅</span>`，与 `remark-emoji` 完全一致。
- 内容中真实 emoji 短码只有 4 个：`:white_check_mark:`(21) `:white_large_square:`(8) `:construction:`(4) `:x:`(3)；其余 `:exposed-core:`、`:12:` 等是正文/依赖名误匹配，两条管线都保持字面量不动。

**文档内插件代码已实测**：§6.3 / §6.4 / §6.5 的示例不是伪代码，已对真实文章跑过对照——

- `diary/2023-years.md`：6 张图（含 2 张手写 `<figure><img>`）属性逐一相同。
- `diary/whatStacks.md`（emoji）、`dev-log/chilpost.md`：归一化后逐字节一致。
- `note/Git-GitHub.md`：唯一差异是表格标签之间的空白字符（`<th>` 前多一个空格），浏览器渲染无差别。

## 6. 迁移方案

### 6.1 目标结构

```
src/plugins/
├── index.ts            # 导出 satteri 处理器配置 + markdownCompiler（RSS）
├── image.ts            # figure + 占位图 hast 插件（含 isRss 分支）
├── link.ts             # 外链 / .md 重写 hast 插件
└── emoji.ts            # emoji 短码 mdast 插件
```

### 6.2 `astro.config.mjs`

```js
import { satteri } from '@astrojs/markdown-satteri'
import { mdastPlugins, hastPlugins } from './src/plugins'

markdown: {
  processor: satteri({
    mdastPlugins,
    hastPlugins,
    features: { rawHtml: true },
  }),
},
```

> `@astrojs/markdown-satteri` 目前是 `astro` 的传递依赖，直接 import 属于依赖传递依赖。**迁移时需显式加入 `dependencies`**（版本跟随 astro 内置的 `^0.4.x`），避免 astro 升级时解析漂移。

### 6.3 图片插件（等价 `rehype-image.ts`）

原实现有**两个分支**，迁移时都必须保留：

1. `<p><img></p>`（Markdown 图片语法）→ 改成 `<figure><img><figcaption>alt</figcaption></figure>`，加占位图属性。
2. 手写 raw HTML 的 `<figure><img></figure>`（如 `diary/2023-years.md` 里的两张 GitHub OG 图）→ **只补占位图属性，不新建 figcaption**（作者已自带）。

已核实：旧产物中这两种图片都带 `src="/placeholder.webp"` + `data-src`。漏掉分支 2 会让手写 figure 的图片失去懒加载。

```ts
import { defineHastPlugin } from 'satteri'

function imageProps(properties: Record<string, unknown>, isRss: boolean) {
  const src = properties.src as string | undefined
  return {
    ...properties,
    decoding: 'async',
    loading: 'lazy',
    referrerPolicy: 'same-origin',
    src: isRss ? src : '/placeholder.webp',
    ...(isRss ? {} : { dataSrc: src }),
    alt: isRss ? properties.alt : 'image',
  }
}

export function imagePlugin(options: { isRss: boolean }) {
  const { isRss } = options
  return defineHastPlugin({
    name: 'figure-image',
    element: {
      filter: ['p', 'img'],
      visit(node, ctx) {
        // 分支 1：<p><img></p> → <figure><img><figcaption>
        if (
          node.tagName === 'p'
          && node.children?.[0]?.type === 'element'
          && node.children[0].tagName === 'img'
        ) {
          const img = node.children[0]
          const alt = img.properties?.alt ?? ''
          ctx.setField(img, 'properties', imageProps(img.properties ?? {}, isRss))
          ctx.setField(node, 'tagName', 'figure')
          ctx.appendChild(node, {
            type: 'element',
            tagName: 'figcaption',
            properties: {},
            children: [{ type: 'text', value: alt }],
          })
          return
        }

        // 分支 2：手写 <figure><img></figure>，只补属性
        if (node.tagName === 'img') {
          const parent = ctx.parent(node)
          const inFigure = parent?.type === 'element' && parent.tagName === 'figure'
          if (inFigure && !node.properties?.dataSrc)
            ctx.setField(node, 'properties', imageProps(node.properties ?? {}, isRss))
        }
      },
    },
  })
}
```

> 注意：`ctx.setField` 的原值是只读快照，必须整体传入新 `properties` 对象；`ctx.parent()` 在同一次遍历中返回同一父节点对象，可直接用于判断。`alt` 在非 RSS 模式固定为 `image`（与原实现一致，因为 `figcaption` 已承载原始 alt）。

### 6.4 链接插件（等价 `rehype-link.ts`）

```ts
import { defineHastPlugin } from 'satteri'

export function linkPlugin() {
  return defineHastPlugin({
    name: 'link-rewrite',
    element: {
      filter: ['a'],
      visit(node, ctx) {
        const href = node.properties?.href
        if (typeof href !== 'string') return
        const next = { ...node.properties }
        if (href.startsWith('http') || href.startsWith('//')) {
          next.target = '_blank'
          next.rel = ['noopener', 'nofollow']
        } else {
          next.href = href.replace(/\.md$/i, '/')
        }
        ctx.setField(node, 'properties', next)
      },
    },
  })
}
```

### 6.5 emoji 插件（等价 `remark-emoji`）

两个取舍：

- **方案 A（推荐，零依赖）**：内置小映射表，只覆盖实际使用的短码；未知短码保持字面量（与现状一致）。
- **方案 B（通用）**：保留 `node-emoji`，用 `get(shortcode)` 查表，删掉 `remark-emoji` / `emoticon` / `mdast-util-find-and-replace`。

方案 A 示意：

```ts
import { defineMdastPlugin } from 'satteri'

const EMOJI: Record<string, string> = {
  white_check_mark: '✅',
  white_large_square: '⬜',
  construction: '🚧',
  x: '❌',
}
const RE = /:\+1:|:-1:|:[\w-]+:/g

export function emojiPlugin() {
  return defineMdastPlugin({
    name: 'emoji',
    text(node, ctx) {
      const value = node.value
      if (!value.includes(':')) return
      RE.lastIndex = 0
      const parts = []
      let last = 0
      let matched = false
      for (const m of value.matchAll(RE)) {
        const ch = EMOJI[m[0].slice(1, -1).replace(/(?:_|-(?!1))/g, '_')]
        if (!ch) continue
        matched = true
        const idx = m.index
        if (idx > last) parts.push({ type: 'text', value: value.slice(last, idx) })
        const label = m[0].slice(1, -1).replace(/(?:_|-(?!1))/g, ' ') + ' emoji'
        parts.push({ type: 'html', value: `<span role="img" aria-label="${label}">${ch}</span>` })
        last = idx + m[0].length
      }
      if (!matched) return
      if (last < value.length) parts.push({ type: 'text', value: value.slice(last) })
      ctx.replaceNode(node, parts)
    },
  })
}
```

> 方案 A 的代价：写新文章用到新 emoji 时要改代码。若嫌麻烦选方案 B（保留 `node-emoji` 约 400 KB 传递依赖）。

### 6.6 RSS 编译器（`src/pages/feed.ts`）

```ts
import { markdownToHtml } from 'satteri'
import { mdastPlugins, hastPluginsForRss } from '~/plugins'

export async function markdownCompiler(markdown: string) {
  return markdownToHtml(markdown, {
    features: { rawHtml: true },
    mdastPlugins,
    hastPlugins: hastPluginsForRss,
  }).html
}
```

差异：RSS 内容的 HTML 序列化会从「省略可选闭合标签 + 自闭合 `<img />`」变为 satteri 的序列化形式；两者均为合法 HTML，订阅端渲染无影响。

## 7. 风险与注意事项

### R1. `/feed` 的运行时依赖（原：SSR 下加载 satteri 原生模块）

> **结论（2026-12-06）**：satteri 的 WASI 产物在 workerd 下报
> `The WASI method is not implemented`（napi-rs 的 WASI 构建依赖 threaded → shared memory + Worker，
> workerd 不支持）。采取下方列出的兜底：`/feed` 改为 `prerender = true`，并把
> cloudflare adapter 的 `prerenderEnvironment` 设为 `'node'`。详见
> [ADR-014](./architecture.md#adr-014feed-改为预渲染以绕开-workerd-的-wasi-限制)。

`/feed` 未 `prerender`，请求期执行 `markdownCompiler`。迁移后该函数会加载 satteri 的原生二进制（`@bruits/satteri-linux-x64-gnu`）。`bun.lock` 已包含各平台 optional 包，Vercel（linux-x64-gnu）安装应无问题；但**原生 `.node` 需被追踪进 serverless 函数包**。Astro Vercel 适配器通常能处理（`sharp` 同类），但必须实机验证：

```bash
IS_NODE=TRUE bun run build && npx astro preview
curl -i http://localhost:4321/feed   # 期望 200 + application/xml + 15 条
```

若失败，备选：把 `/feed` 改为 `export const prerender = true`（构建期生成，彻底去掉运行时原生依赖），或 `/feed` 单独保留 unified 链路（代价是无法删依赖，不推荐）。

### R1b. 与 Cloudflare Workers 迁移（ADR-010）的交叉约束

ADR-010 正在进行，部署目标可能是 `workerd`（默认 `prerenderEnvironment: 'workerd'`，**预渲染也在 workerd 内执行**）。而 `workerd` 不能加载 NAPI `.node` 二进制——这是本次迁移最需要提前确认的冲突点。

已核实的两条缓解事实：

- `satteri` 的 `imports["#binding"]` 声明了 `browser` → `dist/binding.browser.js` → `@bruits/satteri-wasm32-wasi`（WASM 构建）。
- `@cloudflare/vite-plugin` 的默认解析条件是 `["workerd", "worker", "module", "browser"]`（见 `dist/index.mjs` 的 `defaultConditions`），因此 satteri 在 Worker 构建中会解析到 **WASM 绑定**，而不是 `.node`。

仍需注意：

- WASM 包 `@bruits/satteri-wasm32-wasi`（`cpu: "none"`）已列入 `bun.lock`；Windows 本地通常没装，Cloudflare 构建（linux）应能正确拉取。
- 性能低于原生，但仍应快于旧 JS 管线；`/feed` 有 24h 缓存头。
- **必须实测**：`DEPLOY_TARGET=cloudflare bun run build` 后用 `astro preview`（跑在 workerd）请求 `/feed`，确认 WASM 绑定生效、无 `Cannot find native binding`。
- 若 WASM 路径不可用：把 `/feed` 改为 `prerender = true`（预渲染期在构建机 Node 上执行，走原生绑定），是最稳妥的兜底。

### R2. satteri 的图片标记插件会处理「未被占位图替换」的图片

satteri 处理器在用户 hast 插件之后运行 `createImageMarkerPlugin`：若某个 `<img>` 的 `src` 命中 `collect-images` 收集到的本地/远程路径，会被改写成 `__ASTRO_IMAGE_` 标记交给 Astro 图片优化。

- 块级图片：被我们的 figure 插件把 `src` 改成 `/placeholder.webp`，不在收集集合 → **不触发**，行为不变。
- 行内图片（同段落有文字）：我们不处理，若其域名在 `image.domains`（仅 `p.chilfish.top`）→ **会触发**，被 Astro 优化（加宽高、可能换 `src`）。

现状扫描：行内图片只有 `wakatime.com` 的徽章（不在 `image.domains`）和 2022 日记里被 HTML 注释掉的图片，**当前无实际影响**。但需在文档中标注：以后在正文里写 `p.chilfish.top` 的行内图，行为会与现在不同。

### R3. smart punctuation 排版变化

16 篇出现 `......`→`……`、`--`→`–` 的差异。这是改进，但属于**可见内容变化**。实施时若希望零内容 diff，可关闭对应类别。建议接受并在 CHANGELOG 记录。

### R4. `markdown.gfm` / `markdown.smartypants` 已废弃

Astro 7 中这两个顶层配置已 deprecated，但仍会透传给处理器。satteri 分支读 `shared.gfm` / `shared.smartypants` 映射到 `features.gfm` / `smartPunctuation`。迁移后可考虑显式写进 `features` 并在配置里移除旧字段，避免未来 Astro 移除时静默失效。

### R5. `@astrojs/markdown-remark` 移除后不影响 MDX

项目未使用 `@astrojs/mdx`。`astro` 对 `@astrojs/markdown-remark` 是 **optional peer**，未安装时走默认 satteri，不会报错。

## 8. 依赖变更清单

**移除**（`package.json` 中 8 个 + 若干类型）：

```
@astrojs/markdown-remark
unified
remark-parse
remark-rehype
rehype-raw
rehype-rewrite
rehype-stringify
remark-emoji
@types/hast   （改由 satteri 自带，可去）
```

**新增**：

```
@astrojs/markdown-satteri   （dependencies，版本对齐 astro 内置的 ^0.4.x）
```

**传递依赖将随之消失**：`hast-util-select`、`emojilib`、`node-emoji`、`emoticon`、`char-regex`、`skin-tone`、`mdast-util-find-and-replace`（取决于 emoji 方案）。

## 9. 实施步骤

1. **基线快照**：`bun run build`，保存 `dist/client/posts/*/index.html` 关键样本（图片 figure、外链、表格、代码块）。
2. **写插件**：按 §6 落地 `src/plugins/{image,link,emoji}.ts` + 改造 `index.ts`。
3. **切换处理器**：`astro.config.mjs` 用 `satteri(...)` 替换 `unified(...)`。
4. **迁移 RSS**：`markdownCompiler` 改用 `markdownToHtml`。
5. **删依赖**：移除 §8 中的包，新增 `@astrojs/markdown-satteri`，`bun install`。
6. **验证**（见 §10）。
7. **文档**：architecture.md 更新「解析」行 + ADR；CHANGELOG 记录可见变化（smart punctuation）；本文件状态改为「已交付」。

## 10. 验收清单

```bash
bun run check    # 0 error
bun run lint
bun run build
```

产物级核验（构建绿灯 ≠ 功能存在）：

- [ ] 文章页存在 `<figure><img src="/placeholder.webp" ... data-src="..."><figcaption>`，且懒加载脚本生效
- [ ] 外链有 `target="_blank" rel="noopener nofollow"`；站内 `xxx.md` 链接已转为目录 `/`
- [ ] 表格 / 任务列表 / 删除线正常
- [ ] emoji 短码渲染为 `<span role="img" aria-label>`，未命中的保持字面量
- [ ] TOC 锚点可跳转（`id` 与旧产物一致）
- [x] 代码块渲染正确（含 `{3,10}` 行高亮；现已由 Astro 内置 Shiki 提供）
- [ ] `GET /feed` → 200、`application/xml`、15 条、正文图片为绝对 URL、链接为 `https://chilfish.top/posts/<slug>/`
- [ ] 全量 HTML 无 `__ASTRO_IMAGE_` 泄漏、无 `Invalid Date`
- [ ] 无 `remark`/`rehype`/`unified` 相关包残留于 `node_modules`（或至少不在依赖树）

## 11. 待决策（已结）

1. **emoji 方案 A（内置映射，零依赖）** vs **B（保留 node-emoji，通用）** —— 已选 A，4 个短码足够。
2. **smart punctuation 差异**：接受 `……` / `–`（推荐）还是关闭以求逐字节一致 —— 已接受。
3. **`/feed` 渲染模式**：已改 `prerender = true`（workerd 无法运行 satteri 的 WASI 产物，见 [ADR-014](./architecture.md#adr-014feed-改为预渲染以绕开-workerd-的-wasi-限制)）。

## 12. 调研产物

调研期用一次性脚本对 42 篇文章做了两条管线的 A/B 对照（Astro 两个 processor 工厂 + 归一化比较）。脚本已清理，未进入版本库（`temp/scratch*` 命中 `.gitignore`）。

若后续要把「Markdown 输出回归」纳入 CI，可把对照逻辑抽成正式测试（对应 backlog A2），固定几篇代表性文章作为 fixture，断言图片属性、外链属性、emoji 输出与标题 id 不回归。
