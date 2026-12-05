# 交互：键盘、导航、状态与 SSR

> 本站是**预渲染为主**的内容站，交互面极小。组件行为交给 coss / Base UI 原语与浏览器原生能力；这里只写页面层需要统一的部分。

## 1. 键盘

- `Tab` 顺序与视觉顺序一致；不从 `display: none` 的元素进入焦点。
- `Enter` / `Space` 激活当前链接或按钮；原生元素已处理，不重复实现。
- `Esc` 关闭最上层浮层（本站只有图片灯箱），焦点回到触发元素。
- 图标按钮必须有可访问名称；`DarkToggle`、`BackToTop`、图片灯箱关闭按钮都要有 `aria-label`。
- 不做全局快捷键：本站没有高频操作。
- 不手写焦点循环；列表导航就是普通链接。

## 2. 导航

本站**不是 SPA**，页面间是真实的文档跳转。

```astro
<!-- 正确：内部导航用原生 <a> -->
<a href="/blog">Blogs</a>

<!-- 错误：不要引入客户端路由 -->
<Link to="/blog">Blogs</Link>
```

- 内部导航一律 `<a href>`；需要新标签页时加 `target="_blank" rel="noopener noreferrer"`。
- 外部链接统一加 `rel="noopener noreferrer"`；站内另开标签只在版权声明等少数位置使用。
- 路由切换的进度条由 `Layout.astro` 内联脚本监听 `astro:before-preparation` / `astro:after-preparation` 实现，不引入 nprogress 等库。
- 当前页标记用 `aria-current="page"`，视觉降级到颜色与字重。
- 滚动位置由浏览器原生行为负责；不实现 `ScrollRestoration`。

## 3. URL 与状态

| 状态     | 位置                                  | 示例                      |
| -------- | ------------------------------------- | ------------------------- |
| 分页     | URL path                              | `/blog/2/`、`/tags/ts/3/` |
| 当前文章 | URL path                              | `/posts/<slug>/`          |
| 主题     | `localStorage.theme` + `html.dark` 类 | `light` / `dark`          |
| TOC 高亮 | React island 局部状态                 | 不持久化                  |

- 会改变结果集的筛选 / 分页必须进 URL，后退能回到上一次查询。
- 纯展示偏好不写 URL。
- 不把同一状态同时写进 URL、localStorage 和组件状态；选一个来源，其余派生。

## 4. 浮层与焦点

本站只有一个浮层：文章图片灯箱（原生 `<dialog>`）。

- 用 `<dialog>.showModal()`，焦点与遮罩由浏览器处理。
- 打开时锁页面滚动，关闭时恢复（内联脚本负责）。
- 点击遮罩或关闭按钮关闭；`Esc` 由浏览器原生处理。
- 不在 Dialog 里再开 Dialog。

## 5. SSR 与 hydration

- 除 `/music`、`[...all]` 外全部 `prerender = true`（含 `/feed`，见 ADR-014）；构建期取数，运行时零请求。
- 渲染期间**不读取** `window` / `document` / `localStorage` / `matchMedia`。
- 主题首帧由 `Layout.astro` 的 `is:inline` 脚本在 `<body>` 前写入，避免 FOUC；切换由 `DarkToggle.astro` 负责，两者共用 `light` / `dark` 两个类与 `theme` 存储键。
- 主题变化通过 `CustomEvent('theme-change')` 广播，giscus 评论据此同步 iframe 主题。
- 客户端交互只允许出现在：
  - `TableOfContent.tsx`（React island，`client:idle`）
  - 内联 `<script>`：主题、路由进度条、图片灯箱、评论、回到顶部、图片懒加载
- 需要 React 组件时优先**不加 `client:*`**（纯服务端输出）；只有必须读写 DOM 时才做成 island。

## 6. 响应式与触摸

- 移动端优先：基础样式服务窄屏，`sm:` / `md:` / `lg:` 只做增强。
- 断点以 Tailwind 为准：`sm` 640、`md` 800、`lg` 1024。
- 交互元素在触屏上提供默认反馈（浏览器原生）；hover 不是唯一信息来源。
- 触控目标不小于 44×44px；导航项用 `py` 撑高，图标按钮用 `size-8` + 周边留白。
- 用 `dvh` 而非固定 `100vh`；底部安全区用 `env(safe-area-inset-bottom)`。
- **不为移动端引入常驻底部导航**。顶部两行导航已覆盖全部板块；底部栏对阅读站是多余层级。
- 任何宽度都不能横向溢出；超宽内容在自身容器内 `overflow-x-auto`。

## 7. 动效与偏好

- 过渡 150–350ms；进入淡入 + 轻微位移，退出反向。
- `prefers-reduced-motion: reduce` 时保留淡入，去掉位移、缩放与循环装饰动画。
- 加载中的进度条不受减少动态影响，但避免闪烁。
- 浮层不做弹跳；弹性只用于分段指示器这类小控件。

## 8. 状态恢复

- 主题：`localStorage.theme`，首帧内联脚本恢复。
- 分页与当前文章：URL。
- TOC 高亮：组件内派生，不持久化。
- 不引入 store；没有需要跨页共享的客户端状态。
