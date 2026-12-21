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
import type { CategoryDTO, EntryDetailDTO } from "../types.ts";

function createTestSite(
  locale: SupportedLocale = "en",
  overrides: ThemeSettingValues = {},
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
  };
}

function createTestEntry(overrides: Partial<EntryDetailDTO> = {}): EntryDetailDTO {
  return {
    id: 77,
    slug: "secret-notes",
    type: "post",
    status: "published",
    pinned: false,
    listed: true,
    coverImage: "/blob/uploads/cover.png",
    publishedAt: "2026-12-18T00:00:00Z",
    updatedAt: "2026-12-18T00:00:00Z",
    author: { id: 1, username: "xeu", displayName: "Xeu", avatarUrl: null },
    tags: [{ id: 1, slug: "notes", name: "Notes" }],
    category: null,
    locale: "en",
    requestedLocale: "en",
    isFallbackLocale: false,
    availableLocales: ["en"],
    title: "Secret Notes",
    summary: "Summary text",
    aiSummary: null,
    readingTimeMinutes: 3,
    contentMd: "Body",
    renderedHtml: "<p>Body text</p>",
    toc: [],
    features: { hasCode: false, hasMath: false, hasMermaid: false, hasImages: false },
    renderVersion: 2,
    renderMode: "browser-full",
    ...overrides,
  };
}

describe("@openrin/theme-shiue password protection (#516) and categories (#123)", () => {
  test("renders lock badge on PostCard and unlock card on protected Entry without name='password'", async () => {
    const site = createTestSite("en");
    const protectedEntry = createTestEntry({
      isProtected: true,
      passwordHint: "Ask the author",
      readingTimeMinutes: 0,
      renderedHtml: "",
      summary: "",
    });

    const homePage = themeShiue.pages.Home;
    const entryPage = themeShiue.pages.Entry;
    if (!homePage || !entryPage) throw new Error("Required pages missing");

    const homeHtml = await renderHtmlDocument(
      homePage({
        model: { site, entries: [protectedEntry], total: 1, page: 1, pageSize: 10 },
        slots: {},
        render: { origin: "https://rin.example", pathname: "/" },
      }),
    );
    expect(homeHtml).toContain("shiue-protected-pill");
    expect(homeHtml).toContain("Protected");
    const coverBox =
      homeHtml.match(/<div class="shiue-card-cover"[^>]*>[\s\S]*?<\/div>/)?.[0] ?? "";
    expect(coverBox).toContain('aria-hidden="true"');
    expect(coverBox).toContain('alt=""');
    expect(homeHtml).not.toContain('<a class="shiue-card-cover"');

    const entryHtml = await renderHtmlDocument(
      entryPage({
        model: {
          site,
          entry: protectedEntry,
          stats: { entryId: 77, pv: 0, uv: 0 },
          comments: [],
        },
        slots: {},
        render: { origin: "https://rin.example", pathname: "/post/secret-notes" },
      }),
    );
    expect(entryHtml).toContain('data-rin-island="entry-unlock"');
    expect(entryHtml).toContain('data-hydrate="load"');
    expect(entryHtml).toContain('data-slug="secret-notes"');
    expect(entryHtml).toContain('data-locale="en"');
    expect(entryHtml).toContain("rin-entry-unlock-form");
    expect(entryHtml).toContain("data-rin-unlock-form");
    expect(entryHtml).toContain("data-rin-unlock-error");
    expect(entryHtml).toContain("Ask the author");
    expect(entryHtml).toContain('type="password"');
    expect(entryHtml).toContain('data-rin-unlock-input=""');
    expect(entryHtml).toContain('data-rin-unlock-toggle=""');
    expect(entryHtml).toContain('aria-pressed="false"');
    expect(entryHtml).toContain('class="shiue-entry-lock-btn"');
    expect(entryHtml).not.toContain("shiue-pill-button shiue-entry-lock-btn");
    expect(entryHtml).not.toContain('name="password"');
    expect(entryHtml).toContain("shiue-entry-protected-badge");
    expect(entryHtml).not.toContain('class="rin-prose shiue-prose"');
    expect(entryHtml).toContain("data-shiue-desktop-toc");
    expect(entryHtml).toContain("data-rin-ai-summary");
    expect(entryHtml).toContain('<p data-rin-ai-summary-body=""></p>');
    expect(entryHtml).not.toContain("classic-ai-summary-body");
    expect(entryHtml).toContain('<div class="shiue-toc-panel" data-rin-comments-toc-anchor="">');
    expect(
      entryHtml.match(/<ul class="shiue-toc-list" data-rin-toc-list=""><\/ul>/g) ?? [],
    ).toHaveLength(2);
  });

  test("renders clickable category badges on PostCard and Entry header", async () => {
    const site = createTestSite("zh-CN");
    const categorizedEntry = createTestEntry({
      slug: "edge-guide",
      title: "Edge Guide",
      category: { id: 5, slug: "engineering", name: "工程实践" },
      locale: "zh-CN",
      requestedLocale: "zh-CN",
      availableLocales: ["zh-CN"],
    });

    const homePage = themeShiue.pages.Home;
    const entryPage = themeShiue.pages.Entry;
    if (!homePage || !entryPage) throw new Error("Required pages missing");

    const homeHtml = await renderHtmlDocument(
      homePage({
        model: { site, entries: [categorizedEntry], total: 1, page: 1, pageSize: 10 },
        slots: {},
        render: { origin: "https://rin.example", pathname: "/zh-CN" },
      }),
    );
    expect(homeHtml).toContain('class="shiue-category-badge"');
    expect(homeHtml).toContain('href="/zh-cn/categories/engineering"');
    expect(homeHtml).toContain("工程实践");

    const entryHtml = await renderHtmlDocument(
      entryPage({
        model: {
          site,
          entry: categorizedEntry,
          stats: { entryId: 77, pv: 0, uv: 0 },
          comments: [],
        },
        slots: {},
        render: { origin: "https://rin.example", pathname: "/zh-cn/post/edge-guide" },
      }),
    );
    const metaMatch = entryHtml.match(/<div class="shiue-article-meta">[\s\S]*?<\/div>/);
    expect(metaMatch).not.toBeNull();
    expect(metaMatch?.[0]).toContain('class="shiue-category-badge"');
    expect(metaMatch?.[0]).toContain('href="/zh-cn/categories/engineering"');
    expect(metaMatch?.[0]).toContain("工程实践");
  });

  test("renders Categories index and CategoryDetail with breadcrumbs, children, and pagination", async () => {
    const site = createTestSite("en");
    const childCat: CategoryDTO = {
      id: 2,
      slug: "workers",
      name: "Cloudflare Workers",
      description: "Edge runtime tips",
      parentId: 1,
      sortOrder: 1,
      postCount: 4,
    };
    const rootCat: CategoryDTO = {
      id: 1,
      slug: "engineering",
      name: "Engineering",
      description: "Systems and architecture",
      parentId: null,
      sortOrder: 0,
      postCount: 12,
      children: [childCat],
    };

    const categoriesPage = themeShiue.pages.Categories;
    const categoryDetailPage = themeShiue.pages.CategoryDetail;
    if (!categoriesPage || !categoryDetailPage) throw new Error("Required pages missing");

    const indexHtml = await renderHtmlDocument(
      categoriesPage({
        model: { site, categories: [rootCat], flatCategories: [rootCat, childCat] },
        slots: {},
        render: { origin: "https://rin.example", pathname: "/categories" },
      }),
    );
    expect(indexHtml).toContain("shiue-category-card");
    expect(indexHtml).toContain('href="/categories/engineering"');
    expect(indexHtml).toContain('href="/categories/workers"');
    expect(indexHtml).toContain("2 categories");

    const detailHtml = await renderHtmlDocument(
      categoryDetailPage({
        model: {
          site,
          category: childCat,
          ancestors: [{ id: 1, slug: "engineering", name: "Engineering" }],
          children: [],
          entries: [
            createTestEntry({
              slug: "kv-cache",
              title: "Edge Caching",
              category: { id: 2, slug: "workers", name: "Cloudflare Workers" },
            }),
          ],
          total: 15,
          page: 1,
          pageSize: 10,
        },
        slots: {},
        render: { origin: "https://rin.example", pathname: "/categories/workers" },
      }),
    );
    expect(detailHtml).toContain("shiue-category-breadcrumb");
    expect(detailHtml).toContain('href="/categories"');
    expect(detailHtml).toContain('href="/categories/engineering"');
    expect(detailHtml).toContain(
      '<span class="shiue-category-crumb-current" aria-current="page">Cloudflare Workers</span>',
    );
    expect(detailHtml).toContain("Cloudflare Workers");
    expect(detailHtml).toContain("Edge runtime tips");
    expect(detailHtml).toContain('href="/categories/workers/page/2"');
  });

  test("provides complete 4-locale labels and zero left accent borders in Less partials", () => {
    const locales: SupportedLocale[] = ["zh-CN", "zh-TW", "en", "ja"];
    for (const locale of locales) {
      const labels = getShiueLabels(locale);
      expect(labels.protectedBadge.length).toBeGreaterThan(0);
      expect(labels.protectedTitle.length).toBeGreaterThan(0);
      expect(labels.protectedDesc.length).toBeGreaterThan(0);
      expect(labels.passwordHintLabel.length).toBeGreaterThan(0);
      expect(labels.passwordPlaceholder.length).toBeGreaterThan(0);
      expect(labels.showPassword.length).toBeGreaterThan(0);
      expect(labels.hidePassword.length).toBeGreaterThan(0);
      expect(labels.unlockButton.length).toBeGreaterThan(0);
      expect(labels.categoriesTitle.length).toBeGreaterThan(0);
      expect(labels.allCategories.length).toBeGreaterThan(0);
      expect(labels.categoriesCount(3).length).toBeGreaterThan(0);
    }

    const stylesDir = resolve(import.meta.dir, "../styles");
    for (const file of readdirSync(stylesDir)) {
      if (!file.endsWith(".less")) continue;
      const content = readFileSync(resolve(stylesDir, file), "utf8");
      // Ensure no non-zero left accent borders are introduced
      for (const match of content.matchAll(
        /(?<![\w-])border-(?:left|inline-start)[^:]*:\s*([^;]+);/gi,
      )) {
        const val = match[1]?.trim().toLowerCase() ?? "";
        expect(["0", "none"]).toContain(val);
      }
    }
  });
});
