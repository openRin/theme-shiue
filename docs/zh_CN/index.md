# Shiue 瀑布流主题

`shiue`（`@openrin/theme-shiue`）是 OpenRin 官方维护的极简瀑布流博客主题，灵感源自 `OXeu/shiue`。它提供极简吸顶胶囊导航栏、自带 FLIP 动画与 `ResizeObserver` 自适应列数的瀑布流卡片、玫红色（`#d61c59`）阅读排版与文章底部知识共享许可声明。

- **零框架极速 SSR**：基于 Sync Micro-JSX 与纯 Less 构建，无多余前端框架体积。
- **自适应体验**：桌面端双栏阅读与目录滚动高亮，移动端无障碍抽屉导航，原生协同宿主浅色/暗色与多语言切换器。
- **在线预览**：可在 [OpenRin 在线演示站点](https://demo.openrin.org) 体验实装效果。

![Shiue 瀑布流主题首页预览](/screenshots/theme-shiue.webp)

![Shiue 主题文章阅读页，配备双栏目录滚动高亮与清爽排版](/screenshots/theme-shiue-entry.webp)

![Shiue 主题深色模式瀑布流首页效果](/screenshots/theme-shiue-dark.webp)

## 安装与启用

### 1. 安装主题

- **管理后台一键安装**：前往 **管理后台 → 模块** 的社区插件列表，点击安装 `openRin/theme-shiue` 并触发构建部署；
- **或通过环境变量安装**：

```bash
RIN_PLUGINS="openRin/theme-shiue#main"
```

- **或在 `rin.config.ts` 中引入**：

```ts
export default {
  plugins: [
    // ...内置插件
    "openRin/theme-shiue#main",
  ],
};
```

### 2. 在管理后台激活

部署完成后，前往 **管理后台 → 设置 → 主题**，选择 **Shiue** 并点击保存，即可在下方调整全部 9 项主题配置。

## 主题配置项（全部 9 项）

定义于 `src/settings.ts`，在后台「主题设置」中自动渲染为表单：

| 键名（`key`） | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `accentColor` | `color` | `#d61c59` | 玫红强调色，用于链接、当前目录项与文章许可协议链接 |
| `maxColumns` | `select` | `"4"` | 瀑布流最大列数，可选 `"2"` / `"3"` / `"4"` |
| `enableMasonry` | `boolean` | `true` | 开启后使用错落瀑布流排列；关闭后切换为等高网格卡片 |
| `showSiteDescription` | `boolean` | `true` | 在顶部导航栏站点名称下方显示站点简介 |
| `showAdminEntry` | `boolean` | `true` | 在顶部导航栏显示快速进入管理后台的入口图标 |
| `showCoverInList` | `boolean` | `true` | 是否在文章列表卡片中显示封面图 |
| `footerSince` | `text` | `"2020"` | 页脚版权起始年份（与当年不同时显示为 `2020–YYYY`） |
| `articleLicense` | `text` | `"CC BY-NC-SA 4.0"` | 文章页底部版权许可名称（当 `slots.afterProse` 被如 `entry-notice` 等插件填充时自动隐藏） |
| `articleLicenseUrl` | `text` | `"https://creativecommons.org/licenses/by-nc-sa/4.0/"` | 许可协议链接（自动校验 `https?://` 前缀） |

<details>
<summary>开发者参考：清单、SSR 插槽集成、瀑布流引擎与本地校验</summary>

### 清单元数据（`rin.plugin.json`）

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

无独立数据库表或迁移。

### SSR 插槽与宿主集成

- `render.headAssets` / `render.headExtra`：挂载主题 CSS 与插件 `<head>` 扩展（如 `analytics-insights`）；文章包含数学公式（`hasMath`）时按需引入 KaTeX CSS。
- `slots.headerActions`：渲染在 `.shiue-header-right` 导航栏右侧（含宿主主题模式与多语言切换器）；`.shiue-nav` 支持 `iconSvg` / `iconUrl` 图标、桌面端仅图标（`iconOnly`）与 `data-rin-tooltip` 提示。
- `slots.entryMeta`：渲染在 `.shiue-article-meta` 元信息行末尾（接入 `analytics` PV/UV），并附带 `[data-rin-entry-admin-actions]` 钩子，仅对已登录管理员注水渲染。
- `slots.beforeContent`：渲染在文章正文上方 `.shiue-before-content`。
- `slots.afterProse`：渲染在 `<article>` 内正文之后 `.shiue-after-prose`，存在内容时自动替代内置 `articleLicense` 版权块。
- `slots.afterContent`：渲染在文章主体下方 `.shiue-after-content`（接入 `comments` 评论区）。
- `render.footerExtra` 与 `site.footerHtml`：渲染在页脚版权 / RSS / 管理入口行上方（`.shiue-footer-meta`）。
- `render.bodyEndAssets` / `render.bodyEndExtra`：加载客户端增强脚本与插件 Island。

### 原生 Masonry 瀑布流与交互实现

- **自适应瀑布流排版引擎（`[data-shiue-masonry]`）**：读取 `gap`、`--shiue-card-min`（默认 `260px`）与 `--shiue-columns-max`（默认 `4`），结合 `ResizeObserver` 与 `MutationObserver` 将卡片放入最短列；非 `prefers-reduced-motion` 下通过 Web Animations API（`260ms`, `cubic-bezier(0.22, 1, 0.36, 1)`）执行平滑 FLIP 位移动画。
- **暗黑模式同步**：未设置 `builtInThemeToggle`，复用宿主 `headerActions` 切换器，同步监听 `localStorage["rin-theme-mode"]`、`prefers-color-scheme` 与 `html.class`。
- **无障碍移动导航与桌面 TOC**：小屏（`<= 600px`）管理 `inert`、`aria-hidden`、`aria-expanded`、`Escape` 键与焦点回归；桌面目录通过 `IntersectionObserver` 高亮 `aria-current="location"`。

### 本地开发与校验

```bash
bun install
bun run check
bun run test
```

</details>
