# Rin Theme: Shiue

Minimalist sticky pill header, Peace-style Masonry waterfall cards, and rose-pink typography inspired by `OXeu/shiue` — packaged as a build-time community theme for [Rin](https://github.com/openRin/Rin).

## Installation

Set `RIN_PLUGINS` in your Rin repository / Cloudflare Workers build environment:

```bash
RIN_PLUGINS="openRin/theme-shiue#main"
```

Then build Rin normally (`bun run build` or CI/CD deploy). After deployment, open **Admin -> Settings -> Theme** and select **Shiue**.

## Features

- Sticky pill navigation bar with mobile menu & theme mode toggle
- Peace-style Masonry waterfall post cards with optional cover images and reading time
- Rose-pink (`#fc466b`) accent palette & customizable theme settings (`accentColor`, `gridColumns`, `showCoverImages`, `showReadingTime`, `showTagBadges`)
- Zero-Vue SSR rendered via `@openrin/theme-sdk` Sync Micro-JSX + Pure Less (`src/styles/shiue.less`)

## Development

```bash
bun install
bun run check
```
