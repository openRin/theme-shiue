# Shiue 瀑布流主题

`shiue`（包名 `@openrin/theme-shiue`，仓库 `openRin/theme-shiue`）是 OpenRin 官方独立维护的极简瀑布流博客主题，灵感源自 `OXeu/shiue`。它基于 `@openrin/theme-sdk` Sync Micro-JSX 与纯 Less 样式构建，核心特色包括极简吸顶胶囊导航栏、自带 FLIP 位移动画与 `ResizeObserver` 自适应列数的 Masonry 瀑布流卡片、玫红色（`#d61c59`）阅读排版与文章底部知识共享许可声明。

## 架构与目录结构

```text
theme-shiue/
├── rin.plugin.json
├── package.json
├── README.md
├── docs/
│   ├── zh_CN/index.md
│   └── en_US/index.md
└── src/
    ├── index.ts                 # defineTheme 入口：注册 Layout、11 个页面与 shiue 样式
    ├── meta.ts                  # 轻量元数据（不含 builtInThemeToggle，复用宿主顶栏切换器）
    ├── settings.ts              # 8 项主题可配置项 Schema
    ├── labels.ts                # 主题内置多语言标签（菜单、目录、许可协议文案等）
    ├── types.ts                 # 页面 ViewModel 与插槽类型
    ├── layouts/
    │   └── BaseLayout.tsx       # HTML 壳层，编排页头、导航、主区域、页脚与客户端增强脚本
    ├── components/
    │   ├── EntryLockCard.tsx    # 加密文章解锁卡片（entry-unlock Island 挂载点）
    │   ├── PostCard.tsx         # 瀑布流文章卡片（封面、分类、加密徽标、摘要、日期与标签）
    │   ├── ShiueHead.tsx        # <head> 元数据、OG/Twitter 标签、按需 KaTeX 与主题变量注入
    │   ├── ShiueHeader.tsx      # 吸顶胶囊导航栏与无障碍移动端抽屉菜单按钮
    │   ├── ShiueFooter.tsx      # 版权年份范围、RSS 与自定义页脚 HTML
    │   └── ShiueThemeScript.ts  # 亮暗同步、瀑布流排版引擎（FLIP）与桌面 TOC 滚动高亮脚本
    ├── pages/
    │   ├── Home.tsx             # 瀑布流文章首页（[data-shiue-masonry]）与数字分页
    │   ├── Entry.tsx            # 双栏阅读布局、AI 摘要、桌面/移动目录与底部协议卡片
    │   ├── Archive.tsx          # 归档页
    │   ├── Tags.tsx             # 标签页
    │   ├── TagDetail.tsx        # 标签详情页
    │   ├── Categories.tsx       # 分类索引页（树形层级）
    │   ├── CategoryDetail.tsx   # 分类详情页（面包屑、子分类与瀑布流分页）
    │   ├── Moments.tsx          # 随笔页
    │   ├── Friends.tsx          # 友链页
    │   ├── Search.tsx           # 搜索页
    │   └── NotFound.tsx         # 404 页面
    └── styles/
        ├── shiue.less           # 主题 Less 入口（按层叠顺序 @import 各模块局部样式）
        └── _*.less              # 令牌、基础、顶栏、首页、文章、排版、各页面、Island 与响应式局部样式
```

### 原生 Masonry 瀑布流与交互实现（`BaseLayout.tsx`）

`BaseLayout.tsx` 内联零框架原生脚本，驱动以下交互能力：

- **自适应瀑布流排版引擎（`[data-shiue-masonry]`）**：
  - 读取容器计算样式中的 `gap`、`--shiue-card-min`（默认 `260px`）与 `--shiue-columns-max`（默认 `4`，可由 `maxColumns` 覆盖），动态计算列数 `cols` 与卡片宽度，每次将卡片放入当前最短列。
  - 结合 `ResizeObserver` 与 `MutationObserver` 响应图片加载与窗口尺寸变化；当卡片坐标发生移动且用户未开启 `prefers-reduced-motion` 时，使用 Web Animations API（`card.animate`，260ms `cubic-bezier(0.22, 1, 0.36, 1)`）执行平滑 FLIP 位移动画。
- **暗黑模式同步**：未设置 `builtInThemeToggle`，因此直接复用 `@openrin/web-host` 在 `headerActions` 中提供的主题切换按钮；脚本同步监听 `localStorage`（`rin-theme-mode`）、`prefers-color-scheme` 以及 `html.class` 的 `MutationObserver`，实时保持 `data-color-mode` 一致。
- **无障碍移动导航**：小屏下（`<= 600px`）使用 `inert`、`aria-hidden`、`aria-expanded`、`Escape` 键与焦点回归管理抽屉导航。
- **桌面 TOC 高亮**：使用 `IntersectionObserver` 为当前可见章节链接标记 `aria-current="location"`。

## 清单、元数据与主题设置 Schema

### `rin.plugin.json`

| 字段 | 值 |
| --- | --- |
| `manifestVersion` | `2` |
| `id` | `shiue` |
| `kind` | `theme` |
| `name` | `Shiue` |
| `version` | `1.0.0` |
| `author` | `Xeu / Rin` |
| `i18n` | 为 `zh-CN`、`zh-TW`、`ja` 提供本地化 `name` 与 `description`（默认英文） |
| `defaultEnabled` | `true` |
| `locked` | `false` |
| `entry` | `./src/index.ts` |
| `meta` | `./src/meta.ts` |
| `styles` | `./src/styles/shiue.less` |

### 主题设置 Schema（`src/settings.ts`）

| 键名（`key`） | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `accentColor` | `color` | `#d61c59` | 玫红强调色，注入 `--shiue-accent-text`，作用于链接、活跃 TOC 与许可链接。 |
| `maxColumns` | `select` | `"4"` | 瀑布流最大列数，可选 `"2"` / `"3"` / `"4"`，注入 `--shiue-columns-max`。 |
| `enableMasonry` | `boolean` | `true` | 是否在首页启用瀑布流布局（关闭时移除 `data-shiue-masonry` 回退为普通网格）。 |
| `showCoverInList` | `boolean` | `true` | 是否在首页文章卡片中显示封面图。 |
| `showCoverInEntry` | `boolean` | `false` | 是否在文章详情页显示封面图（若封面图与正文首图一致则自动去重隐藏）。 |
| `footerSince` | `text` | `"2020"` | 页脚版权起始年份（若与当年不同则渲染为 `2020–YYYY`）。 |
| `articleLicense` | `text` | `"CC BY-NC-SA 4.0"` | 文章页底部展示的版权许可名称（仅 `type === "post"` 显示；当插件填充 `slots.afterProse` 时自动隐藏，避免重复版权卡片）。 |
| `articleLicenseUrl` | `text` | `"https://creativecommons.org/licenses/by-nc-sa/4.0/"` | 许可协议链接（自动校验 `https?://` 前缀）。 |

## SSR 插槽与宿主集成

- `render.headAssets` / `render.headExtra`：挂载主题 CSS 与插件 `<head>` 扩展（如 `analytics-insights` Meta Beacon）；当文章包含数学公式（`hasMath`）时自动按需引入 KaTeX CSS。
- `slots.headerActions`：渲染在 `.shiue-header-right` 导航栏右侧（含宿主主题模式切换器与多语言切换器）；`.shiue-nav` 导航链接支持 `iconSvg` / `iconUrl` 图标、桌面端仅图标（`iconOnly`，移动端抽屉始终展示文字）与 `data-rin-tooltip` 悬停提示。
- `slots.entryMeta`：渲染在文章详情页 `.shiue-article-meta` 元信息行末尾（接入 `analytics` PV/UV 计数器），并附带空 `[data-rin-entry-admin-actions]` 挂载钩子（`data-entry-id`、`data-entry-pinned`、`data-entry-slug`），仅对已登录管理员注水渲染。
- `slots.beforeContent`：渲染在文章正文上方 `.shiue-before-content`。
- `slots.afterProse`：渲染在 `<article>` 内正文之后 `.shiue-after-prose`，当存在内容时自动替代主题内置的 `articleLicense` 版权块。
- `slots.afterContent`：渲染在文章主体下方 `.shiue-after-content`（接入 `comments` 评论区）。
- `render.footerExtra` 与 `site.footerHtml`：渲染在页脚版权 / RSS / 管理入口行的上方（`.shiue-footer-meta`）。
- `render.bodyEndAssets` / `render.bodyEndExtra`：加载客户端增强脚本与插件 Island。

## 数据库表与迁移

无独立数据库表或迁移。

## 安装、配置与本地开发

### 方式一：通过 `rin.config.ts` 引入

```ts
// rin.config.ts
export default {
  plugins: [
    // ...内置插件
    "openRin/theme-shiue#main",
  ],
};
```

### 方式二：通过环境变量 `RIN_PLUGINS`（适合 Cloudflare Workers CI/CD）

```bash
RIN_PLUGINS="openRin/theme-shiue#main"
```

执行 `bun run build`（或触发自动部署）后，进入管理后台「设置 -> 主题」选择 **Shiue** 并按需调整列数、强调色与版权许可设置。

### 本地开发与校验

```bash
bun install
bun run check
bun run test
```
