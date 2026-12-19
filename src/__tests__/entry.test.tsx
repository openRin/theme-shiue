import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import type { ThemeSettingValues } from "@openrin/contracts/lite";
import { createTranslator } from "@openrin/i18n";
import {
  renderHtmlDocument,
  resolveThemeSettings,
  type ThemeSiteViewModel,
} from "@openrin/theme-sdk";
import { themeShiue, themeShiueSettingsSchema } from "../index.ts";
import { isCoverDuplicatedInProse } from "../pages/Entry.tsx";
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

describe("@openrin/theme-shiue Entry cover deduplication and admin actions hook", () => {
  test("isCoverDuplicatedInProse matches exact, #blurhash, query, trailing-slash, and relative URLs", () => {
    expect(
      isCoverDuplicatedInProse(
        "https://rin.example/blob/uploads/hero.png",
        '<p><img src="https://rin.example/blob/uploads/hero.png" alt="Hero"></p>',
      ),
    ).toBe(true);

    expect(
      isCoverDuplicatedInProse(
        "https://rin.example/blob/uploads/hero.png#blurhash=LEHV6nWB2yk8pyo0adR*.7kCMdnj",
        '<p>Intro</p><p><img src="/blob/uploads/hero.png?w=768#blurhash=abc" alt="Hero"></p>',
      ),
    ).toBe(true);

    expect(
      isCoverDuplicatedInProse(
        "/blob/uploads/hero.png/",
        '<p><img src="/blob/uploads/hero.png" alt="Hero"></p>',
      ),
    ).toBe(true);

    expect(
      isCoverDuplicatedInProse(
        "https://a.example/blob/hero.png",
        '<p><img src="https://b.example/blob/hero.png" alt="Other host"></p>',
      ),
    ).toBe(false);

    expect(
      isCoverDuplicatedInProse(
        "/blob/uploads/cover.png",
        '<p><img src="/blob/uploads/diagram.png" alt="Diagram"></p>',
      ),
    ).toBe(false);

    expect(isCoverDuplicatedInProse("/blob/uploads/cover.png", "<p>No image</p>")).toBe(false);
    expect(isCoverDuplicatedInProse("", '<img src="/blob/uploads/cover.png">')).toBe(false);
  });

  test("isCoverDuplicatedInProse scans ALL body <img> tags and strips URL fragments (#635)", () => {
    const multiImageHtml = [
      '<p><img src="/blob/uploads/diagram-1.png" alt="First"></p>',
      '<p>Middle paragraph</p>',
      '<p><img data-src="/blob/uploads/other.png" src="/blob/uploads/hero.png#blurhash=LEHV6nWB2yk8" alt="Hero"></p>',
      '<p><img src="/blob/uploads/diagram-2.png" alt="Last"></p>',
    ].join("");

    expect(isCoverDuplicatedInProse("/blob/uploads/hero.png", multiImageHtml)).toBe(true);
    expect(
      isCoverDuplicatedInProse("https://rin.example/blob/uploads/hero.png#w=800", multiImageHtml),
    ).toBe(true);
    expect(
      isCoverDuplicatedInProse("/blob/uploads/diagram-2.png#section", multiImageHtml),
    ).toBe(true);
    // Should ignore data-src when actual src differs
    expect(isCoverDuplicatedInProse("/blob/uploads/other.png", multiImageHtml)).toBe(false);
  });

  test("suppresses Entry cover when cover image appears later in multi-image prose (#635)", async () => {
    const shownSite = createTestSite({ showCoverInEntry: true });
    const render = { origin: "https://rin.example", pathname: "/post/multi-img" };

    const laterDuplicateHtml = await renderHtmlDocument(
      themeShiue.pages.Entry!({
        model: {
          site: shownSite,
          entry: createTestEntry({
            coverImage: "/blob/uploads/hero.png#blurhash=abc",
            renderedHtml:
              '<p><img src="/blob/uploads/first.png" alt="first"></p><p><img src="https://rin.example/blob/uploads/hero.png?w=1200#xyz" alt="hero"></p>',
          }),
          stats: { entryId: 9, pv: 0, uv: 0 },
          comments: [],
        },
        slots: {},
        render,
      }),
    );
    expect(laterDuplicateHtml).not.toContain("shiue-entry-cover");
  });

  test("suppresses duplicate Entry cover when showCoverInEntry is enabled (#611)", async () => {
    const shownSite = createTestSite({ showCoverInEntry: true });
    const hiddenSite = createTestSite({ showCoverInEntry: false });
    const render = { origin: "https://rin.example", pathname: "/post/dedup-post" };

    const exactDuplicateHtml = await renderHtmlDocument(
      themeShiue.pages.Entry!({
        model: {
          site: shownSite,
          entry: createTestEntry({
            coverImage: "/blob/uploads/hero.png",
            renderedHtml: '<p><img src="/blob/uploads/hero.png" alt="hero"></p>',
          }),
          stats: { entryId: 9, pv: 0, uv: 0 },
          comments: [],
        },
        slots: {},
        render,
      }),
    );
    expect(exactDuplicateHtml).not.toContain("shiue-entry-cover");

    const blurhashDuplicateHtml = await renderHtmlDocument(
      themeShiue.pages.Entry!({
        model: {
          site: shownSite,
          entry: createTestEntry({
            coverImage: "/blob/uploads/hero.png#blurhash=LEHV6nWB2yk8",
            renderedHtml:
              '<p><img src="https://rin.example/blob/uploads/hero.png?w=1024#blurhash=other" alt="hero"></p>',
          }),
          stats: { entryId: 9, pv: 0, uv: 0 },
          comments: [],
        },
        slots: {},
        render,
      }),
    );
    expect(blurhashDuplicateHtml).not.toContain("shiue-entry-cover");

    const distinctCoverHtml = await renderHtmlDocument(
      themeShiue.pages.Entry!({
        model: {
          site: shownSite,
          entry: createTestEntry({
            coverImage: "/blob/uploads/cover.png",
            renderedHtml: '<p><img src="/blob/uploads/body-chart.png" alt="chart"></p>',
          }),
          stats: { entryId: 9, pv: 0, uv: 0 },
          comments: [],
        },
        slots: {},
        render,
      }),
    );
    expect(distinctCoverHtml).toContain("shiue-entry-cover");

    const disabledCoverHtml = await renderHtmlDocument(
      themeShiue.pages.Entry!({
        model: {
          site: hiddenSite,
          entry: createTestEntry({
            coverImage: "/blob/uploads/cover.png",
            renderedHtml: "<p>No image</p>",
          }),
          stats: { entryId: 9, pv: 0, uv: 0 },
          comments: [],
        },
        slots: {},
        render,
      }),
    );
    expect(disabledCoverHtml).not.toContain("shiue-entry-cover");
  });

  test("renders empty admin actions mount hook inside entry meta row", async () => {
    const site = createTestSite();
    const render = { origin: "https://rin.example", pathname: "/post/dedup-post" };

    const unpinnedHtml = await renderHtmlDocument(
      themeShiue.pages.Entry!({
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
      themeShiue.pages.Entry!({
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
});
