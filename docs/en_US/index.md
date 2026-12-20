# Shiue Theme

`shiue` (`@openrin/theme-shiue`) is an official standalone minimalist waterfall theme for Rin, inspired by `OXeu/shiue`. It pairs a sticky pill header with an adaptive Masonry waterfall feed (with `ResizeObserver` layout and FLIP animations), rose-pink (`#d61c59`) typography, and per-post license footers.

- **Zero-framework SSR**: Built with Sync Micro-JSX and pure Less with zero client framework overhead.
- **Responsive reading & navigation**: Two-column desktop reading layout with TOC scroll-spy, accessible mobile drawer navigation, and host-integrated dark mode and locale switchers.
- **Live Demo**: Try it in action on the [OpenRin Live Demo](https://demo.openrin.org).

![Shiue waterfall theme homepage preview](/screenshots/theme-shiue.webp)

![Shiue theme article reading view with two-column TOC scroll-spy and clean typography](/screenshots/theme-shiue-entry.webp)

![Shiue theme dark mode masonry waterfall homepage](/screenshots/theme-shiue-dark.webp)

## Installation & Activation

### 1. Install the Theme

- **One-click in Admin**: Open **Admin → Modules**, find `openRin/theme-shiue` in the community catalog, install, and redeploy;
- **Or via environment variable**:

```bash
RIN_PLUGINS="openRin/theme-shiue#main"
```

- **Or in `rin.config.ts`**:

```ts
export default {
  plugins: [
    // ...built-in plugins
    "openRin/theme-shiue#main",
  ],
};
```

### 2. Activate in Admin

After deploying, open **Admin → Settings → Theme**, select **Shiue**, save, and customize any of the 9 settings below.

## Theme Settings (All 9 Options)

Defined in `src/settings.ts` and rendered automatically in the Admin theme settings panel:

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `accentColor` | `color` | `#d61c59` | Rose-pink accent color for links, active TOC items, and article license links |
| `maxColumns` | `select` | `"4"` | Maximum Masonry columns (`"2"`, `"3"`, or `"4"`) |
| `enableMasonry` | `boolean` | `true` | Uses a staggered waterfall layout when enabled; switches to uniform grid cards when off |
| `showSiteDescription` | `boolean` | `true` | Displays the site description below the site title in the header |
| `showAdminEntry` | `boolean` | `true` | Shows a quick link icon to the admin dashboard in the navigation bar |
| `showCoverInList` | `boolean` | `true` | Shows cover images on post list cards |
| `footerSince` | `text` | `"2020"` | Copyright start year rendered in the footer (`YYYY` or `footerSince–YYYY`) |
| `articleLicense` | `text` | `"CC BY-NC-SA 4.0"` | License label in post footers (automatically hidden when a plugin populates `slots.afterProse`, e.g., `entry-notice`) |
| `articleLicenseUrl` | `text` | `"https://creativecommons.org/licenses/by-nc-sa/4.0/"` | License URL (validated against `^https?://`) |

<details>
<summary>Developer Reference: Manifest, SSR Slots, Masonry Internals & Local Verification</summary>

### Manifest Metadata (`rin.plugin.json`)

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

No dedicated database tables or migrations.

### SSR Slots & Host Integration

- `render.headAssets` / `render.headExtra`: Stylesheets and plugin `<head>` extensions (e.g., `analytics-insights`); loads KaTeX CSS on demand when `hasMath` is true.
- `slots.headerActions`: Rendered inside `.shiue-header-right` (host theme toggle and locale switcher); `.shiue-nav` supports `iconSvg` / `iconUrl`, desktop `iconOnly`, and `data-rin-tooltip` tooltips.
- `slots.entryMeta`: Rendered in `.shiue-article-meta` (connects `analytics` PV/UV), alongside `[data-rin-entry-admin-actions]` hydrated only for signed-in admins.
- `slots.beforeContent`: Rendered above the article prose inside `.shiue-before-content`.
- `slots.afterProse`: Rendered right after the prose inside `<article>` (`.shiue-after-prose`), replacing the built-in `articleLicense` block when populated.
- `slots.afterContent`: Rendered below the article in `.shiue-after-content` (connects `comments`).
- `render.footerExtra` & `site.footerHtml`: Rendered above the copyright / RSS / Admin row inside `.shiue-footer-meta`.
- `render.bodyEndAssets` / `render.bodyEndExtra`: Client enhancer and plugin island scripts.

### Zero-Framework Masonry & Client Scripts

- **Adaptive Masonry (`[data-shiue-masonry]`)**: Reads computed `gap`, `--shiue-card-min` (`260px`), and `--shiue-columns-max` (`4`), reflowing via `ResizeObserver` and `MutationObserver` into the shortest column with Web Animations API FLIP transitions (`260ms`, `cubic-bezier(0.22, 1, 0.36, 1)`) unless `prefers-reduced-motion` is set.
- **Dark mode sync**: Reuses `@openrin/web-host`'s `headerActions` toggle and synchronizes `data-color-mode` across `localStorage["rin-theme-mode"]`, `prefers-color-scheme`, and `html.class`.
- **Accessible mobile nav & desktop TOC**: Manages `inert`, `aria-hidden`, `aria-expanded`, `Escape` dismissal, and focus restoration below `600px`; highlights active desktop headings with `aria-current="location"` via `IntersectionObserver`.

### Local Verification

```bash
bun install
bun run check
bun run test
```

</details>
