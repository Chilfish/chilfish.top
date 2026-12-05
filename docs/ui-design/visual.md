# 视觉：颜色、字体、间距与动效

> 值来自 [`src/styles/global.css`](../../src/styles/global.css)。组件用法见 [GENERAL.md](./GENERAL.md)，页面结构见 [patterns.md](./patterns.md)，规则依据见 [research.md](./research.md)。

## 设计语言

**先回答，再陈列。** 打开一屏先得到「这是什么、下一步看什么」，明细放在二级区域。

**层级来自取舍。** 一个视图一个视觉焦点，其余全部降级。层级用字号、颜色亮度与留白建立。

**表面从简。** 页面用留白与一条发丝分隔线组织。卡片只承载独立对象；卡片内不再套卡片；一屏只有一层 elevation。

**颜色有上限。** 一个主色、一组中性色、四个语义色。语义色只表达状态，装饰交给内容本身。

**字体建立节奏。** 字号档位之间至少差 2px，用字重与颜色区分层级，不靠微调字号制造层次。

**动效解释变化。** 进入用淡入与轻微位移，退出反向；循环动画只用于加载。

## 1. 颜色

### 1.1 Token

所有颜色在 `src/styles/global.css` 中先定义为 CSS 变量（`:root` 浅色 / `.dark` 深色），再由 `@theme inline` 映射为 Tailwind 的 `color-*` Token。组件里只引用 Token。

| Token                          | 浅色                                     | 深色                            | 用途                   |
| ------------------------------ | ---------------------------------------- | ------------------------------- | ---------------------- |
| `background`                   | `white`                                  | `neutral-950` 95% + 白          | 页面最底层背景         |
| `foreground`                   | `neutral-800`                            | `neutral-100`                   | 正文与标题             |
| `card`                         | `white`                                  | `background` 98% + 白           | 卡片、面板             |
| `popover`                      | `white`                                  | `background` 98% + 白           | 浮层、菜单             |
| `primary`                      | `rgb(29, 155, 240)`                      | `rgb(29, 155, 240)`             | 链接、选中态、焦点环   |
| `primary-foreground`           | `white`                                  | `white`                         | 主色上的文字           |
| `secondary`                    | `black` 4%                               | `white` 4%                      | 次要区域、次要按钮     |
| `muted`                        | `black` 4%                               | `white` 4%                      | 骨架、低强调背景       |
| `muted-foreground`             | `neutral-500` 90% + 黑                   | `neutral-500` 90% + 白          | 说明、时间戳、辅助图标 |
| `accent`                       | `black` 4%                               | `white` 4%                      | hover、选中高亮        |
| `border`                       | `black` 8%                               | `white` 6%                      | 分隔线、卡片边框       |
| `input`                        | `black` 10%                              | `white` 8%                      | 输入框与控件边框       |
| `ring`                         | `primary`                                | `primary`                       | `focus-visible` 环     |
| `destructive`                  | `red-500`                                | `red-500` 90% + 白              | 删除、错误             |
| `destructive-foreground`       | `red-700`                                | `red-400`                       | 危险操作文字与图标     |
| `info` / `success` / `warning` | `blue-500` / `emerald-500` / `amber-500` | 同左                            | 状态色                 |
| `code` / `code-foreground`     | `white` / `foreground`                   | `background` 98% / `foreground` | 行内代码与代码块背景   |

完整值见 [`src/styles/global.css`](../../src/styles/global.css)。新增颜色：先加 CSS 变量，再在 `@theme inline` 映射，最后在组件里引用。

### 1.2 使用规则

```astro
<!-- 正确：语义 Token -->
<div class="bg-background text-foreground">
  <p class="text-muted-foreground">辅助说明</p>
  <a class="text-primary">查看</a>
</div>

<!-- 错误：硬编码 -->
<div class="bg-white text-black">
  <p class="text-gray-500">辅助说明</p>
</div>
```

- 浅色与深色由 `.dark` 下的变量切换，组件里**不写** `dark:` 来覆盖颜色。唯一允许的例外是需要随主题换图的资源（代码块 token 由 `prose.css` 按 `.dark` 切 `--shiki-dark`，同属此列）。
- 状态同时用文字或图标表达，颜色只作辅助。
- `primary` 与白色对比约 3:1，适合链接、图形与焦点环；正文字号需要更高对比时用 `foreground`。
- 正文段落用 `text-foreground`，说明性文字用 `text-muted-foreground`，不要用更浅的灰。
- 正文式行内链接用 `class="link"`（`global.css` 的 `@utility link`）：继承文字色 + 主色 55% 下划线，hover 转主色。站内导航/按钮类链接不用它。

## 2. 字体

| 项   | 值                                                               |
| ---- | ---------------------------------------------------------------- |
| 正文 | `Inter Variable`（`--font-sans-stack`），中文回退系统字体        |
| 标题 | 同正文（`--font-heading` 指向 `--font-sans-stack`）              |
| 等宽 | `Geist Mono Variable`（`--font-mono-stack`），只用于代码/ID/路径 |
| 数字 | `tabular-nums`，用于计数、日期、时长                             |

### 2.1 字号档位

本站实际使用的档位只有下面这些，超出范围的先讨论再引入。

| 层级     | Tailwind                | 用途                        |
| -------- | ----------------------- | --------------------------- |
| 首屏标题 | `text-5xl` ~ `text-7xl` | 仅首页 hero                 |
| 页面标题 | `text-3xl`              | 404 等结果页主标题          |
| 区块标题 | `text-2xl`              | 页头标题、首页 section 标题 |
| 分组标题 | `text-lg` / `text-xl`   | 列表页分组、音乐榜单标题    |
| 强调正文 | `text-base font-medium` | 列表标题、条目名称          |
| 正文     | `text-sm`               | 默认正文、列表描述          |
| 辅助文字 | `text-xs`               | 时间戳、标签、说明          |

- 正文行高：正文段落 1.6–1.8；标题 1.05–1.25。长文本成立时不固定高度。
- 标题与正文**不截断**：允许换行撑高。只有元数据短文本（标签、计数）可以单行省略。
- 数字列右对齐并使用 `tabular-nums`。

## 3. 间距与圆角

### 3.1 间距

基准 4px（Tailwind `1` = 0.25rem）。只用下表的档位。

| 值   | 像素 | 使用场景                |
| ---- | ---- | ----------------------- |
| `1`  | 4px  | 图标与文字间隙          |
| `2`  | 8px  | 列表项内边距、标签间距  |
| `3`  | 12px | 控件内边距、紧凑区块    |
| `4`  | 16px | 卡片内边距、内容区      |
| `6`  | 24px | 区块间距                |
| `10` | 40px | 首页区块间距            |
| `16` | 64px | 页面顶部留白、hero 间距 |

### 3.2 圆角

基于 `--radius: 0.625rem`（10px），按角色分档，**不要全站一个值**。

| Token          | 值   | 本站用法                         |
| -------------- | ---- | -------------------------------- |
| `rounded-md`   | 8px  | 导航项、行内按钮、标签           |
| `rounded-lg`   | 10px | 列表封面图、音乐封面、输入框     |
| `rounded-xl`   | 14px | 提示条、分组容器、`<details>`    |
| `rounded-2xl`  | 18px | Card（组件内置）、头像、精选大图 |
| `rounded-full` | 全圆 | 头像（导航内）、社交图标         |

- 圆角保持同心：外层圆角 ≈ 内层圆角 + 内边距。
- 媒体图块用 `rounded-lg`，不要给每张图套 `rounded-2xl`。
- 不为单个页面发明一次性圆角。

## 4. 阴影与层级

| 层级     | 表达                   | 使用场景             |
| -------- | ---------------------- | -------------------- |
| 页面背景 | 无阴影                 | `background`         |
| 区块     | 留白 + 可选 `border-b` | 页面内容分组         |
| 卡片     | `border` + 极轻阴影    | 独立对象（组件内置） |
| 浮层     | 阴影 + 背景模糊        | Dialog、菜单、灯箱   |

一屏只保留一层 elevation。禁止 `shadow-lg` 级别的大阴影；深度主要靠**背景亮度差**（`background` → `card` → `accent`）与发丝线。

## 5. 动效

| 场景          | 时长      | 缓动           |
| ------------- | --------- | -------------- |
| hover / focus | 150ms     | `ease-out`     |
| 颜色过渡      | 200ms     | `ease-out`     |
| 淡入淡出      | 200–250ms | `--ease-apple` |
| 图片缩放      | 500ms     | `ease-out`     |
| 路由进度条    | 300ms     | `ease-out`     |

```astro
<!-- 常规过渡 -->
<a class="transition-colors duration-200 ease-out hover:text-foreground" />

<!-- 图片轻微缩放 -->
<div class="overflow-hidden"><img class="transition-transform duration-500 group-hover:scale-[1.02]" /></div>
```

- 自定义动效控制在 150–500ms；超过 500ms 会让交互显得迟缓。
- 优先用现代 CSS 能力（`animation-timeline: scroll()`、`transition`），不引入动画库。
- `prefers-reduced-motion: reduce` 时保留淡入，去掉位移与缩放。
- 循环动画只用于加载，不用于装饰。

## 6. 组件映射

本站只 vendored 了三个 coss-ui 组件；别的需要时再按需拷入，不要整包安装。

| 需求         | 组件                                                                     |
| ------------ | ------------------------------------------------------------------------ |
| 独立对象卡片 | `card.tsx`：`Card` / `CardHeader` / `CardPanel` / `CardFooter`           |
| 提示条       | `alert.tsx`：`default` / `error` / `info` / `success` / `warning`        |
| 空状态       | `empty.tsx`：`Empty` / `EmptyHeader` / `EmptyTitle` / `EmptyDescription` |

其余页面结构（页头、列表行、时间线、页脚导航）是本站自己的 `.astro` 组件，样式用 Tailwind 类，不抽成"通用组件"。

导入路径统一为 `~/components/ui/<name>`（`@cp/ui/<name>` 等价）。API 与反例见 [GENERAL.md](./GENERAL.md)。

## 7. 常见反模式

| 症状                      | 做法                                        |
| ------------------------- | ------------------------------------------- |
| 紫蓝渐变、装饰性发光      | 主色 + 中性色；渐变只用于品牌插画或媒体占位 |
| 每张卡都有边框和大阴影    | 默认无容器；留白或一条分隔线分组            |
| 卡片里再套卡片            | 一层表面；分区用分隔线                      |
| 所有区块同样权重          | 一个焦点，其余降级                          |
| 全站一个圆角值            | 按角色分档，见 §3.2                         |
| 字号只差 1–2px            | 使用固定字阶，档位之间至少 2px              |
| 空数据用 0 冒充           | 显示加载中、失败或空状态                    |
| 移动端常驻底部 tab bar    | 顶部两行导航；不为阅读站引入 App 壳         |
| 顶层导航平铺所有页面      | 顶层只放板块，下级视图放进二级导航          |
| 用颜色单独区分成功与失败  | 颜色 + 文字或图标                           |
| `truncate` 裁掉标题与正文 | 允许换行撑高；只有元数据短文本可省略        |

同一事实多处重复、区块底部的口径脚注、「详情 →」这类自证式导航，属于页面层冗余，规则与删除清单见 [information-density.md](./information-density.md)。

## 8. 参考

- [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/)
- [NN/g: Visual Hierarchy](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)
- [NN/g: Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/)
- [NN/g: Cards](https://www.nngroup.com/articles/cards-component/)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [coss UI](https://coss.com/ui) / [Base UI](https://base-ui.com/)
