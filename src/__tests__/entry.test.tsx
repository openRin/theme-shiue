import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { ThemeSettingValues } from "@openrin/contracts/lite";
import { createTranslator } from "@openrin/i18n";
import {
  renderHtmlDocument,
  resolveThemeSettings,
  type ThemeSiteViewModel,
} from "@openrin/theme-sdk";
import { themeShiue, themeShiueSettingsSchema } from "../index.ts";
import type { EntryDetailDTO } from "../types.ts";

function createTestSite(overrides: ThemeSettingValues = {}): ThemeSiteViewModel {
  return {
    siteName: "Shiue Blog",
    siteDescription: "Minimalist waterfall blog",
    siteAvatar: "/avatar.png",
    initialized: true,
    embeddedAdminEnabled: true,
    locale: "en",
    defaultLocale: "en",
    enabledLocales: ["en"],
    localeLinks: [{ locale: "en", label: "English", href: "/", active: true }],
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
    t: createTranslator("en"),
  };
}

function createTestEntry(overrides: Partial<EntryDetailDTO> = {}): EntryDetailDTO {
  return {
    id: 9,
    slug: "dedup-post",
    type: "post",
    status: "published",
    pinned: false,
    listed: true,
    coverImage: "/blob/uploads/hero.png",
    publishedAt: "2026-12-15T00:00:00Z",
    updatedAt: "2026-12-15T00:00:00Z",
    author: { id: 1, username: "xeu", displayName: "Xeu", avatarUrl: null },
    tags: [],
    locale: "en",
    requestedLocale: "en",
    isFallbackLocale: false,
    availableLocales: ["en"],
    title: "Dedup Post",
    summary: "Summary",
    aiSummary: null,
    readingTimeMinutes: 1,
    contentMd: "![hero](/blob/uploads/hero.png)",
    renderedHtml: "<p>Body text</p>",
    toc: [],
    features: { hasCode: false, hasMath: false, hasMermaid: false, hasImages: true },
    renderVersion: 2,
    renderMode: "browser-full",
    ...overrides,
  };
}

describe("@openrin/theme-shiue Entry cover policy and admin actions hook", () => {
  test("never renders cover image in Entry body even with legacy showCoverInEntry setting, while keeping og:image", async () => {
    expect(themeShiueSettingsSchema.some((s) => (s.key as string) === "showCoverInEntry")).toBe(
      false,
    );

    const baseSite = createTestSite();
    const legacySite: ThemeSiteViewModel = {
      ...baseSite,
      themeSettings: {
        ...baseSite.themeSettings,
        showCoverInEntry: true,
      },
    };
    const render = { origin: "https://rin.example", pathname: "/post/cover-policy" };

    const entryPage = themeShiue.pages.Entry;
    if (!entryPage) throw new Error("Entry page missing");
    const html = await renderHtmlDocument(
      entryPage({
        model: {
          site: legacySite,
          entry: createTestEntry({
            slug: "cover-policy",
            coverImage: "/blob/uploads/cover.png",
            renderedHtml: "<p>Body text without images</p>",
          }),
          stats: { entryId: 9, pv: 0, uv: 0 },
          comments: [],
        },
        slots: {},
        render,
      }),
    );

    expect(html).not.toContain("shiue-entry-cover");
    expect(html).not.toContain("<figure");
    expect(html).not.toContain('<img src="/blob/uploads/cover.png"');
    expect(html).toContain(
      '<meta property="og:image" content="https://rin.example/blob/uploads/cover.png"/>',
    );
    expect(html).toContain(
      '<meta name="twitter:image" content="https://rin.example/blob/uploads/cover.png"/>',
    );
  });

  test("renders empty admin actions mount hook inside entry meta row", async () => {
    const site = createTestSite();
    const render = { origin: "https://rin.example", pathname: "/post/dedup-post" };

    const entryPage = themeShiue.pages.Entry;
    if (!entryPage) throw new Error("Entry page missing");

    const unpinnedHtml = await renderHtmlDocument(
      entryPage({
        model: {
          site,
          entry: createTestEntry({ id: 42, slug: "my-post", pinned: false }),
          stats: { entryId: 42, pv: 10, uv: 4 },
          comments: [],
        },
        slots: { entryMeta: <span data-slot="views">10 views</span> },
        render,
      }),
    );
    const metaMatch = unpinnedHtml.match(/<div class="shiue-article-meta">[\s\S]*?<\/div>/);
    expect(metaMatch).not.toBeNull();
    const metaHtml = metaMatch?.[0] ?? "";
    expect(metaHtml).toContain('data-slot="views"');
    expect(metaHtml).toContain(
      '<span class="shiue-entry-admin-actions" data-rin-entry-admin-actions="" data-entry-id="42" data-entry-pinned="0" data-entry-slug="my-post"></span>',
    );

    const pinnedHtml = await renderHtmlDocument(
      entryPage({
        model: {
          site,
          entry: createTestEntry({ id: 43, slug: "pinned-post", pinned: true }),
          stats: { entryId: 43, pv: 10, uv: 4 },
          comments: [],
        },
        slots: {},
        render,
      }),
    );
    expect(pinnedHtml).toContain(
      '<span class="shiue-entry-admin-actions" data-rin-entry-admin-actions="" data-entry-id="43" data-entry-pinned="1" data-entry-slug="pinned-post"></span>',
    );
  });

  test("renders generic data-rin-* TOC and comments anchor attributes", async () => {
    const site = createTestSite();
    const entryPage = themeShiue.pages.Entry;
    if (!entryPage) throw new Error("Entry page missing");
    const html = await renderHtmlDocument(
      entryPage({
        model: {
          site,
          entry: createTestEntry({
            toc: [
              { id: "intro", text: "Intro", depth: 2 },
              { id: "details", text: "Details", depth: 2 },
            ],
          }),
          stats: { entryId: 9, pv: 0, uv: 0 },
          comments: [],
        },
        slots: {},
        render: { origin: "https://rin.example", pathname: "/post/dedup-post" },
      }),
    );

    const tocListMatches = html.match(/<ul class="shiue-toc-list" data-rin-toc-list="">/g) ?? [];
    expect(tocListMatches).toHaveLength(2);
    expect(html).toContain('<div class="shiue-toc-panel" data-rin-comments-toc-anchor="">');
    expect(html).not.toContain("classic-ai-summary-body");
  });

  test("keeps post copyright footer visible even when afterProse slot renders", async () => {
    const entryPage = themeShiue.pages.Entry;
    if (!entryPage) throw new Error("Entry page missing");
    const html = await renderHtmlDocument(
      entryPage({
        model: {
          site: createTestSite(),
          entry: createTestEntry({ type: "post" }),
          stats: { entryId: 9, pv: 0, uv: 0 },
          comments: [],
        },
        slots: { afterProse: <section data-plugin="after-prose">Plugin block</section> },
        render: { origin: "https://rin.example", pathname: "/post/dedup-post" },
      }),
    );
    expect(html).toContain('class="shiue-after-prose"');
    expect(html).toContain('data-plugin="after-prose"');
    expect(html).toContain('class="shiue-article-footer"');
    expect(html).toContain("CC BY-NC-SA 4.0");
  });

  test("styles hide empty admin actions hook and obey Less import boundaries", () => {
    const stylesDir = resolve(import.meta.dir, "../styles");
    const entryLess = readFileSync(resolve(stylesDir, "_entry.less"), "utf8");
    expect(entryLess).toContain(".shiue-entry-admin-actions");
    expect(entryLess).toMatch(/&:empty\s*\{\s*display:\s*none;/);

    for (const file of readdirSync(stylesDir)) {
      if (!file.endsWith(".less")) continue;
      const content = readFileSync(resolve(stylesDir, file), "utf8");
      expect(content).not.toContain('@import "@openrin/ui/styles/');
    }
  });

  test("clamps desktop TOC panel as a flex column so injected footer actions stay visible", () => {
    const responsiveLess = readFileSync(
      resolve(import.meta.dir, "../styles/_responsive.less"),
      "utf8",
    );
    expect(responsiveLess).toContain("max-height: calc(100dvh - 128px);");
    expect(responsiveLess).not.toContain("max-height: calc(100vh - 172px);");
    expect(responsiveLess).toMatch(
      /\.shiue-toc-panel\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column;/,
    );
    expect(responsiveLess).toMatch(/\.shiue-toc-panel\s*>\s*\*\s*\{\s*flex-shrink:\s*0;/);
    expect(responsiveLess).toMatch(
      /\.shiue-toc-panel\s*>\s*nav\s*\{[^}]*flex:\s*0 1 auto;[^}]*min-height:\s*0;/,
    );
    expect(responsiveLess).toMatch(
      /\.shiue-desktop-toc\s+\.shiue-toc-list\s*\{[^}]*flex:\s*0 1 auto;[^}]*min-height:\s*0;/,
    );
  });

  test("aligns non-Shiki code block colors with Shiki github-light/dark tokens", () => {
    const tokensLess = readFileSync(resolve(import.meta.dir, "../styles/_tokens.less"), "utf8");
    expect(tokensLess).toContain("--rin-code-bg: #ffffff;");
    expect(tokensLess).toContain("--rin-code-fg: #24292e;");
    expect(tokensLess).toContain("--rin-code-bg: #24292e;");
    expect(tokensLess).toContain("--rin-code-fg: #e1e4e8;");

    const proseLess = readFileSync(resolve(import.meta.dir, "../styles/_prose.less"), "utf8");
    const preMatch = proseLess.match(/\.shiue-prose pre:not\(\.shiki\)\s*\{([^}]*)\}/);
    expect(preMatch).not.toBeNull();
    expect(preMatch?.[1]).toContain("color: var(--rin-code-fg);");
    expect(preMatch?.[1]).toContain("background: var(--rin-code-bg);");
    expect(preMatch?.[1]).not.toContain("var(--shiue-surface-muted)");
    expect(proseLess).toMatch(
      /\.shiue-prose code\s*\{[^}]*background:\s*var\(--shiue-surface-muted\);/,
    );
  });
});
