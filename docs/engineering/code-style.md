# 代码规范

**项目**: chilfish.top | **最后更新**: 2026-12-06

## TypeScript / Astro / React 风格

### 命名约定

| 类型               | 风格                         | 示例                                         |
| ------------------ | ---------------------------- | -------------------------------------------- |
| Astro / React 组件 | PascalCase                   | `Header`、`BlogList`、`TableOfContent`       |
| 组件文件           | PascalCase（本项目既有约定） | `header.astro` ❌ / `Header.astro` ✅        |
| 页面路由文件       | 小写（Astro 路由约定）       | `index.astro`、`[slug].astro`、`[...all].ts` |
| hooks              | `use` + camelCase            | `useMediaQuery`                              |
| 函数 / 方法        | camelCase                    | `formatDate()`、`getAdjacentPosts()`         |
| 常量               | UPPER_SNAKE_CASE             | `SITE`、`SOCIAL_LINKS`                       |
| 变量 / 参数        | camelCase                    | `postMeta`、`tagName`                        |
| 类型 / 接口        | PascalCase                   | `PostSchema`、`Project`                      |
| 内容集合           | 小写                         | `blog`、`note`                               |

### 文件组织

```ts
// 1. import：外部依赖 → 路径别名（@/）→ 相对路径
import { defineCollection } from 'astro:content'
import { z } from 'astro:content'
import { SITE } from '@/constant/config'

// 2. 类型 / 常量
// 3. 组件 / 函数定义
// 4. private helpers（放文件底部）
```

### Astro 约定

- 每个 `.astro` 组件用 `interface Props` 显式声明接收的 props
- **静态展示组件用 `.astro`**，不引入客户端 JS 除非必要；需要复用 coss 组件时可直接在 `.astro` 渲染 React 组件（不加 `client:*` 即服务端输出）
- `Astro.glob` / `getCollection` 在页面顶部集中取数，不要在模板内散落
- 组件样式优先用 Tailwind 类；`<style>` 内不要用 `@apply`（v4 需要 `@reference`，本项目约定改为 `@utility` 或直接写类名）
- Dark mode 是必需能力，所有组件必须兼容明暗

### React 约定（island）

- 只有需要客户端交互的组件才做成 `.tsx` island（当前仅 TOC）；评论 / 灯箱 / 暗色切换用 `.astro` 内联脚本
- Props 用 `interface Props` 显式类型；组件默认导出
- 客户端副作用（`window` / `document`）放 `useEffect`，并返回 cleanup
- 避免 `any`（含隐式）；数据不可确定时用 `unknown` + 收窄
- className 合并统一用 `cn()`（`~/lib/utils`）

### 禁止事项

| 禁止                                 | 替代方案                    |
| ------------------------------------ | --------------------------- |
| `any`（含隐式）                      | 明确类型 / `unknown` + 收窄 |
| 硬编码色值 / 内联样式                | Tailwind 语义 token         |
| `.astro` 中塞交互逻辑                | 拆成 `.tsx` island          |
| 渲染期读取 `window` / `document`     | `useEffect` / 客户端脚本    |
| 各页面内联重复站点配置               | 集中到 `src/constant/`      |
| wildcard import                      | 显式 import                 |
| `console.log` 遗留                   | 移除或用 lint 拦截          |
| 注释掉的弃用代码                     | 直接删除（git 历史可追溯）  |
| 绕过 `src/plugins/` 写一次性解析逻辑 | 插件化到 `src/plugins/`     |
| 引入 react-router 做客户端路由       | 静态 `<a>` 导航             |

### UI 规范入口

界面相关的全部规则（Token、字号档位、圆角分档、页面类型、导航分层、状态与文案）在
[`docs/ui-design/`](../ui-design/README.md)。写页面前先读该目录的 `README.md`，不要凭感觉或照搬外部模板。

## Tailwind v4 / CSS 约定

- **优先 Tailwind 工具类**；颜色用 `global.css` 的语义 token（`bg-background`、`text-muted-foreground`、`border-border`、`bg-primary`），禁止硬编码 hex
- 全局 token、`@utility` 兼容层在 `src/styles/global.css`；文章排版在 `src/styles/prose.css`
- Dark mode 由 `.dark` 类切换；不要写 `dark:` 覆盖颜色，token 已随主题变化
- coss-ui 组件放 `src/components/ui/`，按需引入，不要整包安装
- 正文式行内链接用 `global.css` 的 `link` utility（`class="link"`），视觉与 `article a` 同一套；不要在页面里手拼下划线类
- 圆角按角色分档（`rounded-md` / `lg` / `xl` / `2xl`），不要全站一个值
- 交互过渡动画 150-300ms
- 移动端优先，再用 `sm:` / `md:` / `lg:` 增强

## 内容约定

- 博客 / 笔记 frontmatter 遵循 [AGENTS.md](../../AGENTS.md) 中的 `postSchema`（title + date 必填）
- 代码高亮由 Astro 内置 Shiki 处理（`astro.config.mjs` 的 `syntaxHighlight` + `shikiConfig`），不手动内联 `<pre>` 样式；配色规则在 `prose.css`，不写 `dark:` 覆盖
- 图片增强走 `src/plugins/image.ts`（satteri hast 插件），不在文章中写死宽高/样式

## 测试规范

测试用 Vitest，配置见 `vitest.config.ts`（`getViteConfig()` 继承 Astro alias 与 Vite 配置）。

### 命名

`methodName_condition_expectedResult()`

```ts
describe('formatDate', () => {
  it('isoInput_returnsZhCnDate', () => { /* ... */ })
})
```

### 规则

- **纯函数优先**：`src/utils/`、`src/plugins/` 的纯函数全部可独立测试，零 mock 成本
- **Fakes over Mocks**：避免 mock 语义漂移
- 测试文件与源码同目录：`*.test.ts`
- **覆盖范围**：utils 纯函数 + Markdown 解析管线（断言输出 HTML 片段）+ 站点常量格式（`constant/redirects.test.ts`）；不做组件快照与 E2E

### 命令

```bash
bun run test         # vitest run
bun run test:watch   # 监听模式
```

## Lint / 类型检查

```bash
bun run lint          # ESLint（@antfu/eslint-config + react + astro + format）
bun run check         # astro check（类型 + content schema）
bun run test          # Vitest（utils + 解析管线）
bun run build         # 生产构建
```

- 禁止 `--no-verify` 跳过 simple-git-hooks 钩子
- `pre-commit` 跑 lint-staged（eslint --fix）；`pre-push` 跑 `check` + `test`
- 无 `TODO()` 遗留（用 `FIXME` + 建 Issue）
