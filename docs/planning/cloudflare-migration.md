# 迁移 Cloudflare Workers（已实施）

**项目**: chilfish.top | **日期**: 2026-12-05（2026-12-06 补记 `/feed` 预渲染） | **状态**: 已实施（Vercel 已移除）

> 起因：Vercel 最近一次生产部署失败，见 [§1](#1-背景vercel-部署失败归因)。本文记录归因、Cloudflare 迁移方案与实测结果。Vercel 相关配置（`@astrojs/vercel`、`vercel.json`）已全部移除。

## 1. 背景：Vercel 部署失败归因

失败部署：`chilfish-65m98ck4w`（commit `fd6150e`，20s 内 Error）。日志关键行：

```
[@astrojs/vercel] Bundling function ../../../../dist/server/entry.mjs
[@astrojs/vercel] An unhandled error occurred while running the "astro:build:done" hook
No "exports" main defined in /vercel/path0/node_modules/estree-walker/package.json
```

**根因**：`@vercel/nft`（构建期静态分析）是 CJS，`require('estree-walker')`；它声明依赖 `estree-walker@2.0.2`（CJS，有 `main`）。本地 `node_modules` 因多层依赖各带一份嵌套副本（`@vercel/nft`、`@rollup/pluginutils` 等各自的 `node_modules/estree-walker` 是 2.0.2），正常解析。而 Vercel 那次是**恢复旧构建缓存后增量安装**（日志显示只装了 280 个包，本地干净安装 866 个），嵌套的 2.0.2 未重建，`require` 落到根部被 hoist 的 `estree-walker@3.0.3`——纯 ESM、`exports` 无 `main`，故报错。

**可复现性**：本地干净安装（`rm -rf node_modules && bun install`）+ 强制 Vercel adapter 构建**成功**，说明不是代码问题，而是依赖布局/构建缓存的环境差异。这类「绿在本地、挂云上」的依赖解析问题在 Vercel 上难以本地复现，是迁移动机之一。

## 2. 现状耦合点（迁移要改哪些）

| 关注点   | 现状                                                                        | 迁移动作                                                                      |
| -------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| 站点框架 | Astro 7 `output: 'server'`（混合渲染）                                      | 无需改                                                                        |
| Adapter  | `astro.config.mjs`：`IS_NODE=TRUE`→`@astrojs/node`，否则`@astrojs/vercel`   | 增加 `DEPLOY_TARGET=cloudflare`→`@astrojs/cloudflare`                         |
| 预渲染页 | 内容页均 `export const prerender = true`                                    | 无需改                                                                        |
| 按需路由 | `music`（请求期 NCM API）、`[...all]`（重定向）；`feed`（RSS）已改预渲染    | 需在 Workers 运行时验证（见 §3）                                              |
| 图片     | **自定义 `Image.astro`** 原 `<img>` + IntersectionObserver 懒加载           | 无 `astro:assets` 依赖，迁移负担极低                                          |
| Node API | `src/` 无 `node:fs` / `node:crypto` 等运行时依赖（仅 content 的代码块示例） | 无需 `nodejs_compat`                                                          |
| Sessions | 全站未使用 `Astro.session`                                                  | 可 `session: false`，省掉 KV 绑定                                             |
| 缓存头   | 全在 `vercel.json`（`/music`、`/feed` 各 86400s；字体长期 immutable）       | 迁到 `public/_headers`（静态资源 + 预渲染 `/feed`）+ `routeRules`（`/music`） |
| 重定向   | 单一来源 `src/constant/redirects.ts` + `[...all]`                           | Astro 路由内处理，无需 `_redirects`                                           |
| DNS      | `chilfish.top` NS 已是 Cloudflare（`miki/byron.ns.cloudflare.com`）         | 自定义域零额外成本                                                            |
| 凭证     | `wrangler` 已 OAuth 登录（Chilfish，含 workers/KV 写权限）                  | 可直接 `wrangler deploy`；CI 用 API Token                                     |

## 3. 实验：真实部署到 Cloudflare Workers

安装 `@astrojs/cloudflare@14.4.10`（peer: astro `^7.4.0` + wrangler `^4.125.0`，当前 astro 7.4.14 / wrangler 4.131.1 均满足）。`astro.config.mjs` 改为三选一 adapter（见该文件），`DEPLOY_TARGET=cloudflare astro build && wrangler deploy`。

**结果**：部署成功 → `https://chilfish-top.chilfish.workers.dev`（Worker 名 `chilfish-top`）。构建产物 `dist/client`（静态）+ `dist/server`（Worker，`entry.mjs`），adapter 自动生成 `dist/server/wrangler.json` 并注入：

- `assets.directory: ../client`（静态资源走 Workers Assets）
- `SESSION` KV 命名空间（自动 provision；未用 sessions，可关闭）
- `IMAGES` Images 绑定（默认 `imageService: 'cloudflare-binding'`）

**路由实测（云端 production worker）**：

| 路由            | 期望         | 实测                              |
| --------------- | ------------ | --------------------------------- |
| `/`             | 200 HTML     | 200 `text/html`                   |
| `/feed`         | 200 XML RSS  | 200 `application/xml`，内容正确   |
| `/music`        | 200 SSR      | 200，真实 NCM 数据渲染（9+20 首） |
| `/posts/cpp/`   | 200 预渲染   | 200                               |
| `/github`       | 302 → GitHub | 302 `https://github.com/Chilfish` |
| `/nonexist-xyz` | 302 → `/404` | 302                               |

> `/music` 能拉到真实数据，说明 `NCM_API` / `NCM_UID`（`astro:env/server`）在 Worker 内生效（本次实验来自 `.env`，生产需在 Cloudflare 侧配置）。

## 4. 关键差异与坑

1. **adapter 不再支持 Pages**：`@astrojs/cloudflare` v13+（Astro 6+）只支持 **Workers**，不再支持 Cloudflare Pages。路线确定是 Workers + Workers Assets（免费额度：静态请求不限量，Worker 调用 10 万次/天）。
2. **运行时是 `workerd`**（非 Node）：`astro dev` / `astro preview` 现在都跑 `workerd`，本地即接近生产。依赖若用 CJS / `require` 等 Node 专有语法可能报错，可用 `optimizeDeps.include` 预编译（本项目纯 ESM，暂无此问题）。
3. **`prerenderEnvironment` 默认 `'workerd'`**：预渲染页也在 `workerd` 跑。若预渲染页依赖 Node API，设 `prerenderEnvironment: 'node'` 回退。**本项目已设为 `'node'`**——`/feed` 改预渲染后仍需在 Node 上执行，否则 satteri 的 WASI 产物在 workerd 下报 `The WASI method is not implemented`（见 [ADR-014](./architecture.md#adr-014feed-改为预渲染以绕开-workerd-的-wasi-限制)）。
4. **缓存头迁移**：`vercel.json` 的 `Cache-Control` 需拆分——
   - 静态资源（`/_astro/*` 等）与预渲染产物（`/feed`）：放 `public/_headers`（已实施）。
   - 按需路由（`/music`）：`_headers` 不作用于 Worker 响应，走 `routeRules` + `Astro.cache.set()`（ADR-012）。
5. **环境变量是构建期烘焙**：`astro.config.mjs` 用 `import.meta.env` 作 `astro:env/server` 的 default，值在**构建时**写入 Worker bundle，生产 CI 必须在**构建步骤**提供 `NCM_API` / `NCM_UID`（GitHub Actions env/secrets，或 Cloudflare Builds 的构建变量）。若改成运行时读取，才用 `wrangler.jsonc` 的 `vars` / `wrangler secret put`。
6. **首次部署会 provision 资源**：`SESSION` KV、`IMAGES` 会自动创建（本次已创建 `chilfish-top-session`）。如不用可 `session: false` 并在配置里移除默认绑定，减少资源。
7. **构建缓存问题（Vercel 教训）**：迁 Cloudflare 后建议 CI 关依赖缓存或 `--frozen-lockfile` 干净装，避免重蹈嵌套依赖丢失的覆辙。

## 5. 已实施的改动

- `astro.config.mjs`：adapter 二选一——默认 `@astrojs/cloudflare`（`prerenderEnvironment: 'node'`）；`IS_NODE=TRUE` 走 `@astrojs/node`（本地/自托管）。移除 `@astrojs/vercel`。
- `session: false`：全站未用 sessions，关闭后不再 provision `SESSION` KV（旧实验创建的可删）。
- 缓存头：`/feed` 改预渲染后由 `public/_headers` 声明；`/_astro/*` 同文件集中声明 immutable；`/music` 走 `routeRules` + `Astro.cache.set()`（ADR-012 / ADR-014）。
- `wrangler.jsonc`：`name: chilfish-top`、`assets → dist/client`、`images`、`vars`（`NCM_API` / `NCM_UID`）、`observability`。
- `package.json`：`deploy` 脚本显式 `IS_NODE=FALSE astro build && wrangler deploy`；`@astrojs/cloudflare`、`wrangler` 进依赖。
- 删除 `vercel.json`；`.gitignore` 清理冗余 `.vercel` 行、加 `.dev.vars`。

## 6. CI/CD：Workers Builds 连 Git（一键）

Cloudflare Workers Builds 的「连仓库即自动部署」就是那个一键设置，**无需自建 GitHub Actions 工作流**。Build 配置存在 Cloudflare 侧（不在 wrangler 配置里），有两种等价入口：

**Dashboard（推荐）**

1. Workers & Pages → 选 `chilfish-top` → **Settings → Build**
2. **Git account / repository** 选 `Chilfish/chilfish.top`，**Git branch** = `main`
3. **Build command**：`bun run build`
4. **Deploy command**：默认 `npx wrangler deploy`（可改 `bunx wrangler deploy`）
5. **Build variables and secrets**：加 `NCM_API`、`NCM_UID`（构建期烘焙所需）
6. Save —— 之后 push 到 `main` 自动构建 + 生产部署；其他分支可开 Preview builds

**CLI / API**

```bash
cf builds workers get "$(cf workers get chilfish-top | jq -er '.id')"   # 查看
# 修改：cf / Builds API（见 api-reference），需 user-owned API token
```

> Builds API 仅支持 user token（account-owned 会 `Invalid token`），所以「一键」实际以 Dashboard 为主。

**回退 / 手动部署**：`bun run deploy`（本地已登录 wrangler）。

## 7. 待办

- [x] `astro.config.mjs` 默认 cloudflare，移除 vercel adapter 依赖
- [x] `session: false`，不再 provision SESSION KV（旧 `chilfish-top-session` 可 Dashboard 删）
- [x] 缓存头：`/feed` 预渲染后走 `public/_headers`；`/_astro/*` 同文件 immutable；`/music` 走 `routeRules`
- [x] `NCM_API` / `NCM_UID` 写入 `wrangler.jsonc` 的 `vars`
- [ ] Dashboard：Workers Builds 连 Git（`bun run build` + 默认 deploy）+ 构建变量
- [ ] 自定义域绑定 `chilfish.top`
- [x] 更新 [architecture.md](./architecture.md) 部署行 + ADR-010
- [ ] 上线后实际请求冒烟（`/feed`、`/music`、重定向、404）
