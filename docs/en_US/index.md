# Shiue Theme

`shiue` (`@openrin/theme-shiue`, repo `openRin/theme-shiue`) is an official standalone minimalist waterfall theme for Rin, inspired by `OXeu/shiue`. Built with `@openrin/theme-sdk` Sync Micro-JSX and pure Less, it pairs a sticky pill header with an adaptive Masonry waterfall feed (complete with `ResizeObserver` layout and FLIP animations), rose-pink (`#d61c59`) typography, and per-post license footers.

## Architecture & Directory Layout

```text
theme-shiue/
├── rin.plugin.json
├── package.json
├── README.md
├── docs/
│   ├── zh_CN/index.md
│   └── en_US/index.md
└── src/
    ├── index.ts                 # defineTheme entry: Layout, 11 pages & shiue stylesheet asset
    ├── meta.ts                  # Lightweight metadata (uses host header theme toggle)
    ├── settings.ts              # 8 configurable theme settings
    ├── labels.ts                # Theme-local multilingual labels (menu, TOC, license)
    ├── types.ts                 # ViewModel & slot interfaces
    ├── layouts/
    │   └── BaseLayout.tsx       # HTML shell composing head, header, main content, footer & scripts
    ├── components/
    │   ├── EntryLockCard.tsx    # Password-protected post unlock card (entry-unlock island)
    │   ├── PostCard.tsx         # Waterfall article card (cover, category, lock badge, summary, date, tags)
    │   ├── ShiueHead.tsx        # <head> metadata, OG/Twitter tags, KaTeX & token overrides
    │   ├── ShiueHeader.tsx      # Sticky pill header & accessible mobile menu toggle
    │   ├── ShiueFooter.tsx      # Copyright year range, RSS & custom footer HTML
    │   └── ShiueThemeScript.ts  # Dark mode sync, Masonry FLIP engine & desktop TOC observer
    ├── pages/
    │   ├── Home.tsx             # Masonry feed ([data-shiue-masonry]) with numeric pagination
    │   ├── Entry.tsx            # Two-column reading layout, AI summary, desktop/mobile TOC & license
    │   ├── Archive.tsx          # Archive view
    │   ├── Tags.tsx             # Tag index
    │   ├── TagDetail.tsx        # Single-tag listing
    │   ├── Categories.tsx       # Hierarchical category index
    │   ├── CategoryDetail.tsx   # Category detail with breadcrumbs, subcategories & pagination
    │   ├── Moments.tsx          # Moments stream
    │   ├── Friends.tsx          # Friend links
    │   ├── Search.tsx           # Full-text search
    │   └── NotFound.tsx         # 404 page
    └── styles/
        ├── shiue.less           # Less entry importing modular partials in cascade order
        └── _*.less              # Tokens, base, header, home, entry, prose, pages, islands & responsive partials
```

### Zero-Framework Masonry & Client Scripts (`BaseLayout.tsx`)

`BaseLayout.tsx` inlines vanilla JS to power interactive features with zero frontend framework overhead:

- **Adaptive Masonry waterfall (`[data-shiue-masonry]`)**:
  - Reads computed `gap`, `--shiue-card-min` (`260px` default), and `--shiue-columns-max` (`4` default, overridden by `maxColumns`) to compute column count and place each card into the shortest column.
  - Uses `ResizeObserver` and `MutationObserver` to reflow smoothly as images load or viewports resize, animating moved cards via the Web Animations API (`260ms`, `cubic-bezier(0.22, 1, 0.36, 1)`) unless `prefers-reduced-motion` is active.
- **Dark mode sync**: Does not set `builtInThemeToggle`, so `@openrin/web-host` automatically renders the standard theme mode toggle inside `headerActions`. The inline script keeps `data-color-mode` synchronized across `localStorage` (`rin-theme-mode`), `prefers-color-scheme`, cross-tab `storage` events, and `html.class` mutations.
- **Accessible mobile navigation**: Manages `inert`, `aria-hidden`, `aria-expanded`, `Escape` dismissal, and focus restoration below `600px`.
- **Desktop TOC scroll-spy**: Highlights active headings with `aria-current="location"` via `IntersectionObserver`.

## Manifest, Metadata & Theme Settings Schema

### `rin.plugin.json`

| Field | Value |
| --- | --- |
| `manifestVersion` | `2` |
| `id` | `shiue` |
| `kind` | `theme` |
| `name` | `Shiue` |
| `version` | `1.0.0` |
| `author` | `Xeu / Rin` |
| `i18n` | Localized `name` and `description` for `zh-CN`, `zh-TW`, and `ja` (default `en`) |
| `defaultEnabled` | `true` |
| `locked` | `false` |
| `entry` | `./src/index.ts` |
| `meta` | `./src/meta.ts` |
| `styles` | `./src/styles/shiue.less` |

### Theme Settings Schema (`src/settings.ts`)

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `accentColor` | `color` | `#d61c59` | Rose-pink accent injected into `--shiue-accent-text` for links, active TOC items, and license links. |
| `maxColumns` | `select` | `"4"` | Maximum Masonry columns (`"2"`, `"3"`, or `"4"`), injected into `--shiue-columns-max`. |
| `enableMasonry` | `boolean` | `true` | Toggles `data-shiue-masonry` on the home feed (falls back to standard grid when disabled). |
| `showCoverInList` | `boolean` | `true` | Show cover images on home feed cards. |
| `showCoverInEntry` | `boolean` | `false` | Show cover image on entry detail pages (automatically suppressed when the cover image matches the first image in the article body). |
| `footerSince` | `text` | `"2020"` | Copyright start year rendered in the footer (`YYYY` or `footerSince–YYYY`). |
| `articleLicense` | `text` | `"CC BY-NC-SA 4.0"` | License label shown in post footers (`type === "post"` only; automatically hidden when a plugin populates `slots.afterProse`, e.g. `openRin/plugin-entry-notice`). |
| `articleLicenseUrl` | `text` | `"https://creativecommons.org/licenses/by-nc-sa/4.0/"` | License URL (validated against `^https?://`). |

## SSR Slots & Host Integration

- `render.headAssets` / `render.headExtra`: Stylesheets and plugin `<head>` slots (such as `analytics-insights` meta beacons); automatically loads KaTeX CSS when `hasMath` is true.
- `slots.headerActions`: Rendered inside `.shiue-header-right` (host theme toggle, locale switcher, and plugin controls). Navigation links in `.shiue-nav` support `iconSvg` / `iconUrl`, desktop `iconOnly` (always visible in the mobile drawer), and `data-rin-tooltip` hover bubbles.
- `slots.entryMeta`: Rendered in `.shiue-article-meta` (connects `analytics` PV/UV counters), alongside an empty `[data-rin-entry-admin-actions]` mount hook (`data-entry-id`, `data-entry-pinned`, `data-entry-slug`) hydrated only for signed-in admins.
- `slots.beforeContent`: Rendered above the article prose inside `.shiue-before-content`.
- `slots.afterProse`: Rendered right after the article prose inside `<article>` (`.shiue-after-prose`), replacing the built-in `articleLicense` footer when present to avoid duplicate copyright notices.
- `slots.afterContent`: Rendered below the article in `.shiue-after-content` (connects `comments`).
- `render.footerExtra` & `site.footerHtml`: Rendered above the copyright / RSS / Admin row inside `.shiue-footer-meta`.
- `render.bodyEndAssets` / `render.bodyEndExtra`: Client enhancer and plugin island scripts.

## Database Tables & Migrations

None.

## Installation & Development

### Option 1: `rin.config.ts`

```ts
// rin.config.ts
export default {
  plugins: [
    // ...built-in plugins
    "openRin/theme-shiue#main",
  ],
};
```

### Option 2: `RIN_PLUGINS` Environment Variable

```bash
RIN_PLUGINS="openRin/theme-shiue#main"
```

Run `bun run build` (or deploy via CI/CD), then open **Admin -> Settings -> Theme**, select **Shiue**, and customize columns, accent color, and license metadata.

### Local Verification

```bash
bun install
bun run check
bun run test
```
