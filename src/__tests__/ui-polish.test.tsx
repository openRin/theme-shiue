import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { SupportedLocale, ThemeSettingValues } from "@openrin/contracts/lite";
import { createTranslator } from "@openrin/i18n";
import {
  renderHtmlDocument,
  resolveThemeSettings,
  type ThemeSiteViewModel,
} from "@openrin/theme-sdk";
import { themeShiue, themeShiueSettingsSchema } from "../index.ts";
import { getShiueLabels } from "../labels.ts";
import type { EntrySummaryDTO } from "../types.ts";

function createTestSite(
  locale: SupportedLocale = "en",
  overrides: ThemeSettingValues = {},
  siteOverrides: Partial<ThemeSiteViewModel> = {},
): ThemeSiteViewModel {
  return {
    siteName: "Shiue Blog",
    siteDescription: "Minimalist waterfall blog",
    siteAvatar: "/avatar.png",
    initialized: true,
    embeddedAdminEnabled: true,
    locale,
    defaultLocale: "en",
    enabledLocales: ["en", "zh-CN", "zh-TW", "ja"],
    localeLinks: [{ locale, label: locale, href: "/", active: true }],
    navItems: [{ label: "Home", href: "/", active: true }],
    modules: {
      tags: true,
      comments: true,
      search: true,
      moments: true,
      friends: true,
      analytics: true,
      "analytics-insights": true,
      "ai-summary": true,
      importer: false,
      notifications: true,
      mcp: true,
    },
    themeSettings: resolveThemeSettings(themeShiueSettingsSchema, overrides),
    t: createTranslator(locale),
    ...siteOverrides,
  };
}

function createSummaryEntry(overrides: Partial<EntrySummaryDTO> = {}): EntrySummaryDTO {
  return {
    id: 1,
    slug: "uniform-card",
    type: "post",
    status: "published",
    pinned: false,
    listed: true,
    coverImage: "/blob/uploads/cover.png",
    publishedAt: "2026-12-18T00:00:00Z",
    updatedAt: "2026-12-18T00:00:00Z",
    author: { id: 1, username: "xeu", displayName: "Xeu", avatarUrl: null },
    tags: [{ id: 1, slug: "design", name: "Design" }],
    category: null,
    locale: "en",
    requestedLocale: "en",
    isFallbackLocale: false,
    availableLocales: ["en"],
    title: "Uniform Card Height",
    summary: "Short summary text.",
    aiSummary: null,
    readingTimeMinutes: 2,
    ...overrides,
  };
}

describe("@openrin/theme-shiue UI polish (#627, #628, #631, #632, #633)", () => {
  test("centers footer and refines copyright typography (#627)", () => {
    const footerLess = readFileSync(resolve(import.meta.dir, "../styles/_footer.less"), "utf8");
    expect(footerLess).toContain("justify-content: center;");
    expect(footerLess).toContain("align-items: center;");
    expect(footerLess).toContain("text-align: center;");
    expect(footerLess).toContain("font-size: 0.75rem;");
    expect(footerLess).toContain("font-weight: 400;");
    expect(footerLess).toContain("var(--rin-text-muted)");
    expect(footerLess).not.toContain("justify-content: space-between;");
  });

  test("renders .shiue-card-body and uniform grid rules for non-masonry mode (#628)", async () => {
    const homePage = themeShiue.pages.Home;
    if (!homePage) throw new Error("Home page missing");
    const site = createTestSite("en", { enableMasonry: false });
    const html = await renderHtmlDocument(
      homePage({
        model: { site, entries: [createSummaryEntry()], total: 1, page: 1, pageSize: 10 },
        slots: {},
        render: { origin: "https://rin.example", pathname: "/" },
      }),
    );

    const listTag = html.match(/<section class="shiue-article-list"[^>]*>/)?.[0] ?? "";
    expect(listTag).toContain('class="shiue-article-list"');
    expect(listTag).not.toContain("data-shiue-masonry");
    expect(html).toContain('class="shiue-card-body"');

    const homeLess = readFileSync(resolve(import.meta.dir, "../styles/_home.less"), "utf8");
    expect(homeLess).toContain(".shiue-article-list:not(.is-masonry)");
    expect(homeLess).toContain("align-items: stretch;");
    expect(homeLess).toContain("height: 100%;");
    expect(homeLess).toContain(".shiue-card-body");
    expect(homeLess).toContain("margin-top: auto;");
    expect(homeLess).toContain("padding-top: 12px;");

    const masonrySetting = themeShiueSettingsSchema.find((s) => s.key === "enableMasonry");
    expect(masonrySetting?.description).toContain("uniform-height");
    expect(masonrySetting?.i18n?.["zh-CN"]?.description).toContain("等高");
    expect(masonrySetting?.i18n?.["zh-TW"]?.description).toContain("等高");
    expect(masonrySetting?.i18n?.ja?.description).toContain("高さ揃え");
  });

  test("aligns search row, input wrapper, and submit button inside search pill (#631)", () => {
    const islandsLess = readFileSync(resolve(import.meta.dir, "../styles/_islands.less"), "utf8");
    expect(islandsLess).toContain("html.theme-shiue .rin-search-row");
    expect(islandsLess).toContain("html.theme-shiue .rin-search-input-wrap");
    expect(islandsLess).toContain("html.theme-shiue .rin-search-input-wrap .rin-input");
    expect(islandsLess).toContain("flex: 1 1 auto;");
    expect(islandsLess).toContain("width: 100%;");
    expect(islandsLess).toContain("min-width: 0;");
  });

  test("renders site subtitle in header brand when showSiteDescription is enabled (#632)", async () => {
    const homePage = themeShiue.pages.Home;
    if (!homePage) throw new Error("Home page missing");
    const render = { origin: "https://rin.example", pathname: "/" };

    const shownHtml = await renderHtmlDocument(
      homePage({
        model: { site: createTestSite("en"), entries: [], total: 0, page: 1, pageSize: 10 },
        slots: {},
        render,
      }),
    );
    expect(shownHtml).toContain('class="shiue-brand"');
    expect(shownHtml).toContain('<span class="shiue-site-desc">Minimalist waterfall blog</span>');

    const hiddenHtml = await renderHtmlDocument(
      homePage({
        model: {
          site: createTestSite("en", { showSiteDescription: false }),
          entries: [],
          total: 0,
          page: 1,
          pageSize: 10,
        },
        slots: {},
        render,
      }),
    );
    expect(hiddenHtml).not.toContain("shiue-site-desc");

    const emptyDescHtml = await renderHtmlDocument(
      homePage({
        model: {
          site: createTestSite("en", { showSiteDescription: true }, { siteDescription: "   " }),
          entries: [],
          total: 0,
          page: 1,
          pageSize: 10,
        },
        slots: {},
        render,
      }),
    );
    expect(emptyDescHtml).not.toContain("shiue-site-desc");
  });

  test("renders Admin Dashboard icon button in header across all 4 locales and honors showAdminEntry (#633)", async () => {
    const homePage = themeShiue.pages.Home;
    if (!homePage) throw new Error("Home page missing");
    const render = { origin: "https://rin.example", pathname: "/" };
    const locales: SupportedLocale[] = ["zh-CN", "zh-TW", "en", "ja"];

    for (const locale of locales) {
      const labels = getShiueLabels(locale);
      const html = await renderHtmlDocument(
        homePage({
          model: { site: createTestSite(locale), entries: [], total: 0, page: 1, pageSize: 10 },
          slots: {},
          render,
        }),
      );
      const headerMatch = html.match(/<header class="shiue-header">[\s\S]*?<\/header>/);
      expect(headerMatch).not.toBeNull();
      const headerHtml = headerMatch?.[0] ?? "";
      expect(headerHtml).toContain('href="/admin/"');
      expect(headerHtml).toContain("shiue-admin-entry");
      expect(headerHtml).toContain(`aria-label="${labels.adminDashboard}"`);
      expect(headerHtml).toContain(`title="${labels.adminDashboard}"`);
      expect(headerHtml).toContain("<svg");
    }

    const hiddenBySettingHtml = await renderHtmlDocument(
      homePage({
        model: {
          site: createTestSite("en", { showAdminEntry: false }),
          entries: [],
          total: 0,
          page: 1,
          pageSize: 10,
        },
        slots: {},
        render,
      }),
    );
    expect(hiddenBySettingHtml).not.toContain("shiue-admin-entry");
    expect(hiddenBySettingHtml).not.toContain('href="/admin/"');

    const hiddenByDisabledAdminHtml = await renderHtmlDocument(
      homePage({
        model: {
          site: createTestSite("en", { showAdminEntry: true }, { embeddedAdminEnabled: false }),
          entries: [],
          total: 0,
          page: 1,
          pageSize: 10,
        },
        slots: {},
        render,
      }),
    );
    expect(hiddenByDisabledAdminHtml).not.toContain("shiue-admin-entry");
    expect(hiddenByDisabledAdminHtml).not.toContain('href="/admin/"');
  });

  test("folds header utility actions inside nav menu without settings border and shows Rin version in footer", async () => {
    const homePage = themeShiue.pages.Home;
    if (!homePage) throw new Error("Home page missing");
    const render = { origin: "https://rin.example", pathname: "/" };
    const html = await renderHtmlDocument(
      homePage({
        model: {
          site: createTestSite("en", {}, {
            appVersion: "1.0.2-dev",
          } as Partial<ThemeSiteViewModel>),
          entries: [],
          total: 0,
          page: 1,
          pageSize: 10,
        },
        slots: { headerActions: "UTILITY_MARKER" },
        render,
      }),
    );

    const navMatch = html.match(
      /<nav id="shiue-site-nav" class="shiue-nav"[^>]*>([\s\S]*?)<\/nav>/,
    );
    expect(navMatch).not.toBeNull();
    const navHtml = navMatch?.[1] ?? "";
    expect(navHtml).toContain('class="shiue-nav-actions"');
    expect(navHtml).toContain("UTILITY_MARKER");
    expect(navHtml).toContain("shiue-admin-entry");
    expect(html).toContain("Rin v1.0.2-dev / Shiue");

    const headerLess = readFileSync(resolve(import.meta.dir, "../styles/_header.less"), "utf8");
    const iconBtnBlock = headerLess.match(/\.shiue-header-icon-btn\s*\{[\s\S]*?\}/)?.[0] ?? "";
    expect(iconBtnBlock).toContain("border: 0;");
    expect(iconBtnBlock).toContain("background: transparent;");
    expect(iconBtnBlock).not.toContain("border: 1px solid");
    expect(headerLess).toContain(".shiue-nav > a");

    const responsiveLess = readFileSync(
      resolve(import.meta.dir, "../styles/_responsive.less"),
      "utf8",
    );
    expect(responsiveLess).toContain(".shiue-header.is-menu-ready .shiue-nav-actions");
    expect(responsiveLess).toContain("order: -1;");
    expect(responsiveLess).toContain(".shiue-header.is-menu-ready .shiue-nav > a");

    const noVersionHtml = await renderHtmlDocument(
      homePage({
        model: { site: createTestSite("en"), entries: [], total: 0, page: 1, pageSize: 10 },
        slots: {},
        render,
      }),
    );
    expect(noVersionHtml).toContain("<span>Rin / Shiue</span>");
  });

  test("prevents mobile navbar from rendering desktop layout before footer scripts or on page switches (openRin/Rin#644)", async () => {
    const homePage = themeShiue.pages.Home;
    if (!homePage) throw new Error("Home page missing");
    const render = {
      origin: "https://rin.example",
      pathname: "/",
      footerExtra: '<script src="https://example.invalid/blocking.js"></script>',
    };
    const html = await renderHtmlDocument(
      homePage({
        model: { site: createTestSite("en"), entries: [], total: 0, page: 1, pageSize: 10 },
        slots: {},
        render,
      }),
    );

    const headMatch = html.match(/<head>[\s\S]*?<\/head>/)?.[0] ?? "";
    expect(headMatch).toContain("shiue-js");

    const headerEndIdx = html.indexOf("</header>");
    const mainStartIdx = html.indexOf("<main");
    const blockingScriptIdx = html.indexOf("blocking.js");
    const menuReadyIdx = html.indexOf("is-menu-ready");
    expect(headerEndIdx).toBeGreaterThan(-1);
    expect(mainStartIdx).toBeGreaterThan(headerEndIdx);
    expect(blockingScriptIdx).toBeGreaterThan(mainStartIdx);
    expect(menuReadyIdx).toBeGreaterThan(headerEndIdx);
    expect(menuReadyIdx).toBeLessThan(mainStartIdx);
    expect(menuReadyIdx).toBeLessThan(blockingScriptIdx);

    const baseLess = readFileSync(resolve(import.meta.dir, "../styles/_base.less"), "utf8");
    expect(baseLess).toContain("overflow-x: clip;");

    const responsiveLess = readFileSync(
      resolve(import.meta.dir, "../styles/_responsive.less"),
      "utf8",
    );
    expect(responsiveLess).toContain("html.theme-shiue.shiue-js .shiue-nav-toggle[hidden]");
    expect(responsiveLess).toContain(":where(html.theme-shiue.shiue-js) .shiue-header .shiue-nav");
    expect(responsiveLess).toContain(
      "html.theme-shiue:not(.shiue-js) .shiue-header:not(.is-menu-ready) .shiue-nav",
    );
  });

  test("uses high-contrast dark controls and scopes content-visibility away from masonry", () => {
    const tokensLess = readFileSync(resolve(import.meta.dir, "../styles/_tokens.less"), "utf8");
    const darkBlock =
      tokensLess.match(
        /html\.theme-shiue\.dark,\s*html\.theme-shiue\[data-color-mode="dark"\]\s*\{([\s\S]*?)\}/,
      )?.[1] ?? "";
    expect(darkBlock).toContain("--shiue-button-fill: #f4f4f5;");
    expect(darkBlock).toContain("--shiue-button-hover: #e4e4e7;");
    expect(darkBlock).toContain("--shiue-button-pressed: #d4d4d8;");
    expect(darkBlock).toContain("--shiue-button-text: #18181b;");
    expect(darkBlock).toContain("--shiue-nav-active-fill: #f4f4f5;");
    expect(darkBlock).toContain("--shiue-nav-active-text: #18181b;");

    const entryLess = readFileSync(resolve(import.meta.dir, "../styles/_entry.less"), "utf8");
    expect(entryLess).not.toContain("html.theme-shiue.dark .shiue-entry-lock-btn");

    const homeLess = readFileSync(resolve(import.meta.dir, "../styles/_home.less"), "utf8");
    const nonMasonryCard =
      homeLess.match(
        /\.shiue-article-list:not\(\.is-masonry\)\s+\.shiue-post-card\s*\{([\s\S]*?)\}/,
      )?.[1] ?? "";
    expect(nonMasonryCard).toContain("content-visibility: auto;");
    expect(nonMasonryCard).toContain("contain-intrinsic-size: auto 340px;");
    const basePostCard = homeLess.match(/^\.shiue-post-card\s*\{([\s\S]*?)\}/m)?.[1] ?? "";
    expect(basePostCard).not.toContain("content-visibility");

    const pagesLess = readFileSync(resolve(import.meta.dir, "../styles/_pages.less"), "utf8");
    const momentItem = pagesLess.match(/\.shiue-moment-item\s*\{([\s\S]*?)\}/)?.[1] ?? "";
    expect(momentItem).toContain("content-visibility: auto;");
    expect(momentItem).toContain("contain-intrinsic-size: auto 180px;");
  });

  test("guards against hardcoded rgb box-shadows and ensures dark focus-ring token", () => {
    const stylesDir = resolve(import.meta.dir, "../styles");
    for (const file of readdirSync(stylesDir)) {
      if (!file.endsWith(".less") || file === "_tokens.less") continue;
      const content = readFileSync(resolve(stylesDir, file), "utf8");
      for (const match of content.matchAll(/box-shadow\s*:\s*([^;]+);/gi)) {
        const val = match[1] ?? "";
        expect(val).not.toMatch(/rgba?\(/i);
      }
    }

    const tokensLess = readFileSync(resolve(stylesDir, "_tokens.less"), "utf8");
    const darkBlock =
      tokensLess.match(
        /html\.theme-shiue\.dark,\s*html\.theme-shiue\[data-color-mode="dark"\]\s*\{([\s\S]*?)\}/,
      )?.[1] ?? "";
    expect(darkBlock).toContain("--shiue-focus-ring: rgb(238 238 238 / 0.22);");
    expect(darkBlock).toMatch(/--shiue-shadow-rest:\s*[^;]*rgb\(0 0 0 \//);
    expect(darkBlock).toMatch(/--shiue-shadow-lift:\s*[^;]*rgb\(0 0 0 \//);
  });

  test("wraps global :focus-visible in :where() and uses control-border + mobile 16px on inputs", () => {
    const stylesDir = resolve(import.meta.dir, "../styles");
    const baseLess = readFileSync(resolve(stylesDir, "_base.less"), "utf8");
    expect(baseLess).toContain(":where(html.theme-shiue) :where(:focus-visible)");
    expect(baseLess).not.toMatch(/^html\.theme-shiue\s+:focus-visible\s*\{/m);

    const tokensLess = readFileSync(resolve(stylesDir, "_tokens.less"), "utf8");
    expect(tokensLess).toContain("--rin-control-border: var(--shiue-control-border);");

    const entryLess = readFileSync(resolve(stylesDir, "_entry.less"), "utf8");
    expect(entryLess).toContain("border: 1px solid var(--shiue-control-border);");
    expect(entryLess).toContain("@media (max-width: 640px), (pointer: coarse)");

    const islandsLess = readFileSync(resolve(stylesDir, "_islands.less"), "utf8");
    expect(islandsLess).toContain("html.theme-shiue .rin-search-form:focus-within");
    expect(islandsLess).not.toMatch(/\.rin-search-form:focus-within\s*\{[^}]*outline:\s*2px/);
    expect(islandsLess).toContain("box-shadow: 0 0 0 3px var(--shiue-focus-ring);");
  });
});
