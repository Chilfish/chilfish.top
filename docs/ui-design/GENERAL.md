# 通用组件规范

> 本站只 vendor 了三个 coss-ui 组件。**不要手写裸 `<div>` 模拟已有组件**，也不要为了"统一"去引入整包组件库。
>
> coss-ui 基础：Base UI（无头无障碍原语）+ Tailwind CSS v4 + CVA（变体管理）。

## 0. 全局规则

### 0.1 现有组件

| 文件                          | 导出                                                                                                                     | 用途         |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------ |
| `src/components/ui/card.tsx`  | `Card` / `CardHeader` / `CardTitle` / `CardDescription` / `CardAction` / `CardPanel`（别名 `CardContent`）/ `CardFooter` | 独立对象卡片 |
| `src/components/ui/alert.tsx` | `Alert` / `AlertTitle` / `AlertDescription` / `AlertAction`                                                              | 行内提示条   |
| `src/components/ui/empty.tsx` | `Empty` / `EmptyHeader` / `EmptyMedia` / `EmptyTitle` / `EmptyDescription` / `EmptyContent`                              | 空状态       |

**需要别的组件时**：从 coss-ui 按需拷到 `src/components/ui/`，改内部导入路径为 `~/lib/utils`，跑一次 `bun run check` 确认类型通过。不要 `bun add` 整包。

### 0.2 导入路径

```ts
// 正确
import { Card } from '@cp/ui/card'          // @cp/* 与 ~/* 等价，本项目常用 @cp
import { Alert } from '@cp/ui/alert'
import { Empty, EmptyTitle, EmptyDescription } from '@cp/ui/empty'

// 错误
import { Card } from '~/components/ui/card'  // 可以跑，但与项目内既有写法不一致
import { Card } from '../../components/ui/card'  // 不要相对路径
```

### 0.3 类名合并

`.tsx` 里用 `cn()`；`.astro` 里用 `class:list`。

```tsx
import { cn } from '~/lib/utils'

<div className={cn('base-class', isActive && 'text-foreground', className)} />
```

```astro
<div class:list={['base-class', isActive && 'text-foreground', className]} />
```

### 0.4 不要再给组件加 padding

coss-ui 组件已处理内部结构与对齐。外层再包 padding 会破坏基线对齐；需要间距时在**容器**上加 `gap` 或 `py`。

---

## 1. Card（独立对象卡片）

```astro
import { Card, CardHeader, CardTitle, CardDescription, CardPanel } from '@cp/ui/card'

<Card className="trans-all bg-hover">
  <CardHeader>
    <CardTitle>Weibo-archiver</CardTitle>
    <CardDescription>将新浪微博导出存档备份的在线工具</CardDescription>
  </CardHeader>
  <CardPanel>{/* 主要内容 */}</CardPanel>
</Card>
```

**使用规则**

- 卡片承载**独立对象**（一个项目、一篇文章的精选位），不是页面区块的默认容器。
- 同质记录（文章列表、音乐榜单）用**列表 + 分隔线**，比卡片更容易扫读。
- 卡片内不再嵌套卡片；需要分区用分隔线。
- 圆角由组件内置（`rounded-2xl`），不要覆盖。
- 需要整张卡片可点击时，用一层 `card-overlay` 绝对定位链接覆盖，而不是把内容包进 `<a>`（保证标题可选、可复制）。

```astro
<Card className="group relative">
  <CardHeader>…</CardHeader>
  <a href={project.url} class="card-overlay z-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-primary" aria-label={`打开 ${project.name}`} />
</Card>
```

**反例**

| 反例                                   | 为什么错                         |
| -------------------------------------- | -------------------------------- |
| 页面每个区块都套一层 Card              | 一屏多层 elevation，视觉噪音     |
| 20 条同质记录用大卡片展示              | 卡片提高比较成本，列表列位置更稳 |
| `rounded-3xl shadow-xl` 覆盖在 Card 上 | 破坏组件圆角与 elevation 约定    |

---

## 2. Alert（行内提示条）

```astro
import { Alert, AlertTitle, AlertDescription } from '@cp/ui/alert'

<Alert variant="warning" className="mt-4">
  本文发布于 2023/07/13，内容可能已过时。
</Alert>

<!-- 带标题与说明 -->
<Alert variant="error">
  <AlertTitle>加载失败</AlertTitle>
  <AlertDescription>网易云接口暂时不可用，稍后再来看看。</AlertDescription>
</Alert>
```

**变体**：`default` / `error` / `info` / `success` / `warning`。

**规则**

- Alert 用于**页面内联**的持续状态，不用于一次性反馈。
- 变体只表达状态，不要用 `default` 来当装饰边框。
- 文案写「发生了什么 + 下一步」，不写「出错了」。

---

## 3. Empty（空状态）

```astro
import { Empty, EmptyTitle, EmptyDescription } from '@cp/ui/empty'

<Empty>
  <EmptyTitle>暂无数据</EmptyTitle>
  <EmptyDescription>网易云接口暂时不可用，稍后再来看看。</EmptyDescription>
</Empty>
```

**规则**

- 空状态回答三件事：这里是什么、为什么现在空、下一步做什么。
- 紧凑区域可省略 `EmptyHeader` / `EmptyMedia`，保留标题与说明。
- 不摆假数据、占位卡片或灰色骨架来"补满"布局。

文案对照见 [feedback.md §1](./feedback.md#1-空状态)。

---

## 4. 图标

| 场景                  | 来源                               | 尺寸                   |
| --------------------- | ---------------------------------- | ---------------------- |
| `.astro` 组件（多数） | `@lucide/astro`                    | `class="icon"`（16px） |
| `.tsx` island         | `lucide-react`                     | `className="size-4"`   |
| 品牌图标（GitHub 等） | `simple-icons` + `BrandIcon.astro` | `class="icon"`         |
| 社交图标              | `simple-icons` + `Socials.astro`   | 固定品牌色             |

- 图标颜色继承文字（`currentColor`），辅助图标用 `text-muted-foreground`。
- **禁止** `#000` / `#fff`；用 Token。
- 品牌图标用真实的品牌标志（`simple-icons`），不要用近似字形。
- 每个图标按钮必须有 `aria-label`；纯装饰图标标 `aria-hidden="true"`。

`icon` 是 `global.css` 里的 `@utility`：`inline-block size-4`。不要给同一图标再叠 `h-4 w-4`。

---

## 5. 常见反模式

| 错误                                                | 正确做法                               |
| --------------------------------------------------- | -------------------------------------- |
| 手写 `<div class="bg-white rounded-xl shadow p-6">` | `<Card>`                               |
| `text-black dark:text-white`                        | `text-foreground`                      |
| `bg-white dark:bg-gray-900`                         | `bg-background` / `bg-card`            |
| `<hr />` 分组两个区块                               | 一条 `border-t border-border` 或留白   |
| 导入 `@/components/ui/*`                            | 导入 `@cp/ui/*` 或 `~/components/ui/*` |
| 为了一个对话框引入整包组件库                        | 按需拷入单个组件文件                   |
| 给 `Card` 再包一层 `p-4`                            | 间距加在容器上                         |
| 同一数字在标题、正文、脚注各写一遍                  | 只保留层级最高的一处                   |
