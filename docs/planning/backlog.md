# 任务清单（Backlog）

**项目**: chilfish.top | **最后更新**: 2026-12-05

> 未决任务清单，跨阶段收拢。阶段计划完成后用 `git mv` 移入 `docs/archive/`。

## 当前候选

### A. 规范收尾

| 编号 | 任务                                                                   | 前置条件                | 状态   |
| ---- | ---------------------------------------------------------------------- | ----------------------- | ------ |
| A1   | `simple-git-hooks` 增加 pre-push 门禁                                  | 无                      | 已交付 |
| A2   | 引入 Vitest 单元测试，覆盖 `src/utils/`、`src/plugins/` 纯函数         | 无                      | 已交付 |
| A3   | 建立 `.github/` issue / PR 模板                                        | 无                      | 待办   |
| A4   | 首次里程碑发布时回填 `CHANGELOG.md` 历史                               | 确定首个版本号          | 待办   |
| A5   | 按需补 `docs/reviews/`、`docs/requirements/`、`docs/ui-design/`        | 新增大功能/独立设计系统 | 待办   |
| A6   | 修复 `astro check` 类型错误（17 处，依赖升级后出现）                   | 无                      | 已交付 |
| A7   | 验证门禁补产物级检查：`dist` 端点存在 / 无 `Invalid Date` / 无调试输出 | 无                      | 已交付 |
| A8   | GitHub Actions CI：lint / check / test / build                         | A1、A2                  | 已交付 |

### A'. Markdown 管线

| 编号 | 任务                                                               | 前置条件                                                                     | 状态   |
| ---- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------- | ------ |
| M1   | Markdown 处理器 unified → satteri，移除 remark/rehype 8 个直接依赖 | 调研完成，见 [迁移计划](./markdown-pipeline-migration.md)                    | 已交付 |
| M2   | 实测 `/feed` 在 SSR 与 Cloudflare `workerd` 下的 satteri WASM 绑定 | M1；依赖 [ADR-010](./architecture.md#adr-010部署平台迁移-cloudflare-workers) | 已交付 |
| M3   | 决定 emoji 策略：内置映射（零依赖）vs 保留 `node-emoji`            | M1                                                                           | 已交付 |

### B. 内容与体验（候选，按优先级排）

| 编号 | 任务                                                            | 前置条件 | 状态   |
| ---- | --------------------------------------------------------------- | -------- | ------ |
| B1   | 检查 `redirects.ts` 覆盖历史博客旧链接                          | 无       | 待办   |
| B2   | 全站死链与图片路径巡检                                          | 无       | 待办   |
| B3   | 确认 sitemap / RSS feed / robots.txt 输出完整性                 | 无       | 已交付 |
| B4   | RSS 正文内的 Markdown 相对链接（`../xxx/`）转绝对地址           | 无       | 待办   |
| B5   | 评估 `index` / `archives` / `sponsors` 等按需路由是否改为预渲染 | 无       | 待办   |

### E. Astro 生态（见 [astro-ecosystem.md](./astro-ecosystem.md)）

| 编号 | 任务                                                                | 前置条件             | 状态 |
| ---- | ------------------------------------------------------------------- | -------------------- | ---- |
| E1   | 评估是否放弃 ClientRouter 以启用 `security.csp`（二者互斥）         | 需先决定导航架构     | 待办 |
| E2   | `/music` 改为 Server Island（预渲染外壳 + `server:defer`）          | 无；与 E3 二选一即可 | 待办 |
| E3   | 复核 `/music` 缓存策略与上游接口频率是否匹配（当前 24h + swr 1h）   | 无                   | 待办 |
| E4   | 按需补 issue / PR 模板时同步补 `dependabot.yml`（官方生态版本跟随） | A3                   | 待办 |

## 约定

- 阶段 / 工作流完成后 review（更新文档 + 验收）
- 任务完成 → 移到 archive 或标注已交付
- 新 Bug 模式先写 postmortem，预防项同步到 AGENTS.md
