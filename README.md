# Rin Theme: Shiue

Minimalist sticky pill header, Peace-style Masonry waterfall cards, and rose-pink typography inspired by `OXeu/shiue` — packaged as an official standalone theme for [Rin](https://github.com/openRin/Rin).

## Installation

Set `RIN_PLUGINS` in your Rin repository or Cloudflare Workers build environment:

```bash
RIN_PLUGINS="openRin/theme-shiue#main"
```

Or add `"openRin/theme-shiue#main"` to `rin.config.ts`, then build Rin normally (`bun run build` or CI/CD deploy). After deployment, open **Admin -> Settings -> Theme** and select **Shiue**.

## Features

- Sticky pill header with accessible mobile menu and host-integrated theme mode toggle
- Adaptive Peace-style Masonry waterfall cards (`ResizeObserver` + Web Animations FLIP transitions)
- Rose-pink (`#d61c59`) accent palette and customizable settings (`accentColor`, `maxColumns`, `enableMasonry`, `showCoverInList`, `showCoverInEntry`, `footerSince`, `articleLicense`, `articleLicenseUrl`)
- Zero-Vue SSR rendered via `@openrin/theme-sdk` Sync Micro-JSX + pure Less (`src/styles/shiue.less`)

## Documentation

- [中文开发文档](./docs/zh_CN/index.md)
- [English Developer Docs](./docs/en_US/index.md)

## Development

```bash
bun install
bun run check
```
