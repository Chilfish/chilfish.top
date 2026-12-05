# 贡献指南

欢迎为 chilfish.top 贡献代码。本文档包含开发环境搭建、代码规范、提交流程和质量标准。

## 前置条件

- **[Bun](https://bun.sh/)**（推荐）或 Node.js 22+
- 一个 Cloudflare 账号（用于部署）

## 快速开始

```bash
# 克隆仓库
git clone <repo-url>
cd chilfish.top

# 安装依赖
bun install

# 启动开发服务器
bun dev

# 生产构建
bun run build

# 类型 + 内容 schema 检查
bun run check

# Lint
bun run lint

# 单元测试
bun run test
```

## 项目结构

```
chilfish.top/
├── src/
│   ├── content/            # 内容集合（blog/、note/，Markdown）
│   ├── pages/              # 页面路由（混合渲染，静态页 prerender）
│   ├── layouts/            # 布局（Layout / PostDetails / BlogListLayout）
│   ├── components/         # common/、post/、music/、ui/（.astro + .tsx island）
│   ├── lib/                # cn() 类名合并
│   ├── plugins/            # Markdown 解析/增强管线
│   ├── utils/              # 工具函数（post / date / fetchMusic）
│   ├── constant/           # 站点配置 / 重定向 / 技术栈
│   ├── styles/             # global.css（token）+ prose.css
│   └── types/              # 类型声明
├── docs/                   # 项目文档（Float 结构）
│   ├── planning/           #   架构 / 任务清单
│   ├── engineering/        #   工程规范
│   ├── postmortem/         #   事后分析
│   └── development-log/    #   按天开发日志
└── package.json
```

## Commit 规范

本项目使用 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/) 规范：

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

**类型**（type）：

- `feat` — 新功能 / 新页面
- `fix` — Bug 修复
- `docs` — 文档变更
- `refactor` — 重构（无功能变化）
- `perf` — 性能优化
- `test` — 测试
- `chore` — 构建/工具配置
- `style` — 格式/样式
- `content` — 内容更新（文章 / 笔记）

**范围**（scope）：`blog`、`note`、`theme`、`layout`、`page`、`utils`、`plugins`、`music`、`build` 等

**示例**：

```
feat(blog): add remarkjs-diy-md post
fix(theme): fix dark mode contrast
content(note): add event-emitter note
docs: adopt Float documentation structure
```

## 代码风格

详细规范见 [docs/engineering/code-style.md](./docs/engineering/code-style.md)。

### TypeScript

- **Strict mode 开启**：`tsconfig.json` 中 `strict: true`
- 所有函数参数和返回值必须有类型注解
- 避免 `any`；必要时用 `unknown` + 类型守卫

### Astro / React

- **静态展示组件用 `.astro`**；需要客户端交互的用 `.tsx` island（当前仅 TOC）；评论 / 灯箱 / 暗色切换用 `.astro` 内联脚本
- Astro 组件用 `interface Props` 显式声明 props
- React island 中 `window` / `document` 访问放 `useEffect`，并返回 cleanup
- 组件文件 PascalCase（本项目既有约定），类名合并统一用 `cn()`（`~/lib/utils`）

### ESLint

项目使用 `@antfu/eslint-config` + React / Astro 插件，运行：

```bash
bun run lint
```

## 样式规则

- **优先 Tailwind v4 工具类**；全局 token 在 `src/styles/global.css`，文章排版在 `src/styles/prose.css`
- **禁止硬编码颜色**：复用语义 token（`bg-background`、`text-muted-foreground` 等）
- **Dark Mode 一等公民**：所有组件必须兼容浅色/深色主题
- **移动端优先**：用 `sm:`/`md:`/`lg:` 增强

## 内容约定

- 博客 / 笔记 frontmatter 遵循 `src/content.config.ts` 的 `postSchema`：`title` + `date` 必填，`draft: true` 不发布
- Markdown 增强走 `src/plugins/`，不在文章内散落一次性逻辑

## PR 流程

### PR 前自查

- [ ] 类型检查通过：`bun run check`
- [ ] Lint 通过：`bun run lint`
- [ ] 单元测试通过：`bun run test`
- [ ] 构建成功：`bun run build`
- [ ] 无硬编码色值
- [ ] Dark Mode 兼容
- [ ] 交互逻辑在 `.tsx` island，而非 `.astro` 静态组件
- [ ] 站点配置集中在 `src/constant/`，无页面内联重复
- [ ] 内容文章 frontmatter 完整
- [ ] 纯逻辑改动附带 Vitest 用例
- [ ] UI 变更附带截图（浏览器实测）

### Commit 信息

- 遵循 Conventional Commits
- 英文描述（`feat(blog): ...`）
- 关联 Issue 时在 body/footer 中引用

## 测试指南

Vitest 已接入（`vitest.config.ts` 用 `getViteConfig()` 继承 Astro 配置）。`src/utils/`、`src/plugins/` 的纯函数与解析管线优先补测试，命名 `methodName_condition_expectedResult()`。不做组件快照与 E2E。

## 文档

- 新功能需更新 `docs/engineering/` 或 `docs/planning/` 下对应文档（索引见 [docs/README.md](./docs/README.md)）
- 重大架构变更需更新 `docs/planning/architecture.md`（ADR 格式）
- 新的 Bug 模式需创建 Postmortem 报告（参考 [docs/postmortem/TEMPLATE.md](./docs/postmortem/TEMPLATE.md)）
- 开发记录写入 `docs/development-log/YYYY-MM-DD.md`

## 相关资源

- [Astro 文档](https://docs.astro.build/)
- [React 文档](https://react.dev/)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [Cloudflare Workers](https://developers.cloudflare.com/workers/)
- [Astro 生态取舍](./docs/planning/astro-ecosystem.md)
