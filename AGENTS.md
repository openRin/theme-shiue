# AGENTS.md — `@openrin/theme-shiue`

Official standalone editorial theme plugin (`rin.plugin.json`, `manifestVersion: 2`, `kind: "theme"`, id `shiue`) for OpenRin apps: minimalist sticky pill header, adaptive Masonry waterfall cards, rose-pink reading typography, and light/dark appearance switching.

## Commands & Layout

- `bun run`: `check` (`tsc --noEmit`).
- Less compile verification: `bunx --package less lessc src/styles/shiue.less /dev/null`.
- Layout: `rin.plugin.json`, `src/index.ts` (exports `RinTheme` with `Layout` & pages), `src/meta.ts`, `src/settings.ts`, `src/labels.ts`, `src/types.ts`, `src/layouts/`, `src/components/`, `src/pages/`, `src/styles/shiue.less` (+ modular `_*.less` partials), `docs/zh_CN/` & `docs/en_US/`.

## Branching & Release Governance

- Develop on `main` (`dev` is source-only — never publish `dev` to npm on push).
- Release train: `main` → daily `nightly` (when changed) → `release/X.Y` branch (`alpha` → `rc` → `release`). Features land on `main` only; bugfixes land on `main` first and cherry-pick to active `release/*` when applicable.
- Commits: Conventional (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`).

## Issue & PR Fix Protocol

When fixing `#N`:
1. Keep changes strictly localized to this theme (`src/`, `rin.plugin.json`, `docs/`).
2. Verify with `bun run check`, Less compilation (`bunx --package less lessc src/styles/shiue.less /dev/null`), and concrete visual/runtime evidence where UI changes.
3. Commit with `Fixes #N`, push `main` (and cherry-pick to active `release/*` if applicable).
4. Comment on `#N` in `en_US` with the fix summary, verification evidence, commit SHA(s), and upgrade channel/version.

## Theme Architecture & Boundaries

- **Files**: Target `<300` lines per non-test source file. No `.mjs` (`.ts`/`.tsx`/`.js` only).
- **Allowed Imports**: Themes may ONLY import `@openrin/jsx`, `@openrin/ui/ssr`, `@openrin/ui/dom`, `@openrin/theme-sdk`, `@openrin/i18n`, `@openrin/contracts`, and `lucide`. NEVER import D1, `@openrin/db`, `@openrin/server`, `@openrin/edge-core`, `cloudflare:workers`, or Node-only APIs.
- **SSR & Routing**: Render via Sync Micro-JSX (`jsxImportSource: "@openrin/theme-sdk"`). Use `buildPaginationHref` from `@openrin/theme-sdk` for pagination URLs instead of hand-rolling `/page/${p}` helpers. Never add React or Vue to theme SSR/islands; client enhancements (`ShiueThemeScript.ts`) must remain zero-framework vanilla TS.
- **Icons & Safety**: No hand-written `<svg>` — use `<Icon icon={...} />` (`@openrin/ui/ssr` + `lucide`). `strict: true`, avoid `any`.
- **Styling & Plugin Customization**: Pure `.less` (no Tailwind). Customize plugins/islands exclusively via documented `--rin-*` CSS custom properties (e.g. `--rin-comment-*` on `html.theme-shiue`) instead of overriding internal plugin DOM selectors (`[data-rin-comment-*]`, `.rin-comment-*`). NEVER bare-`@import "@openrin/ui/styles/*.less"` (enforced by `@openrin/cli` build guard).
- **Theme Settings & I18N**: Keep theme-owned labels in `src/labels.ts` and settings schema in `src/settings.ts` / `src/meta.ts` — never leak theme copy into core packages.
- **No Cover Image Inside Entry Pages**: Cover images are only for list cards (`PostCard.tsx`) and OpenGraph/Twitter meta (`og:image`); NEVER render cover images inside `Entry.tsx` or reintroduce `showCoverInEntry`.
- **Layout & Parity**: Keep footer centered with subtle `12px` muted typography; non-masonry grid mode (`:not(.is-masonry)`) must stretch cards to uniform row height with bottom-aligned metadata; keep header subtitle (`showSiteDescription`) and `/admin/` icon (`showAdminEntry`) parity with `theme-classic`, and never introduce left accent borders (especially on rounded corners).
- **Docs Sync (Mandatory)**: Update bilingual docs in `docs/zh_CN/` and `docs/en_US/` whenever theme settings, visual behavior, or `rin.plugin.json` change.
