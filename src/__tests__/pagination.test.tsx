import { describe, expect, test } from "bun:test";
import { createTranslator } from "@openrin/i18n";
import {
  renderHtmlDocument,
  resolveThemeSettings,
  type ThemeSiteViewModel,
} from "@openrin/theme-sdk";
import { buildPaginationItems } from "../components/ShiuePagination.tsx";
import { themeShiue, themeShiueSettingsSchema } from "../index.ts";
import type { EntrySummaryDTO, MomentDTO } from "../types.ts";

function createTestSite(): ThemeSiteViewModel {
  return {
    siteName: "Shiue Blog",
    siteDescription: "Minimalist waterfall blog",
    siteAvatar: "/avatar.png",
    initialized: true,
    embeddedAdminEnabled: false,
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
      analytics: false,
      "analytics-insights": false,
      "ai-summary": false,
      importer: false,
      notifications: false,
      mcp: false,
    },
    themeSettings: resolveThemeSettings(themeShiueSettingsSchema, {}),
    t: createTranslator("en"),
  };
}

function makeEntry(id: number): EntrySummaryDTO {
  return {
    id,
    slug: `post-${id}`,
    type: "post",
    status: "published",
    pinned: false,
    listed: true,
    coverImage: null,
    publishedAt: "2026-12-19T08:00:00.000Z",
    updatedAt: "2026-12-19T08:00:00.000Z",
    author: { id: 1, username: "alice", displayName: "Alice", avatarUrl: null },
    tags: [{ id: 1, slug: "tech", name: "Tech" }],
    category: { id: 1, slug: "notes", name: "Notes" },
    locale: "en",
    requestedLocale: "en",
    isFallbackLocale: false,
    availableLocales: ["en"],
    title: `Post ${id}`,
    summary: `Summary ${id}`,
    aiSummary: null,
    readingTimeMinutes: 2,
  };
}

function makeMoment(id: number): MomentDTO {
  return {
    id,
    authorId: 1,
    authorName: "Alice",
    authorAvatar: null,
    contentMd: `Moment ${id}`,
    renderedHtml: `<p>Moment ${id}</p>`,
    media: [],
    createdAt: "2026-12-19T08:00:00.000Z",
    updatedAt: "2026-12-19T08:00:00.000Z",
  };
}

describe("@openrin/theme-shiue windowed pagination", () => {
  test("computes folded pagination windows without single-page ellipsis gaps", () => {
    expect(buildPaginationItems(1, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(buildPaginationItems(1, 10)).toEqual([1, 2, 3, "ellipsis", 10]);
    expect(buildPaginationItems(2, 10)).toEqual([1, 2, 3, "ellipsis", 10]);
    expect(buildPaginationItems(4, 10)).toEqual([1, 2, 3, 4, 5, "ellipsis", 10]);
    expect(buildPaginationItems(5, 10)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 10]);
    expect(buildPaginationItems(7, 10)).toEqual([1, "ellipsis", 6, 7, 8, 9, 10]);
    expect(buildPaginationItems(10, 10)).toEqual([1, "ellipsis", 8, 9, 10]);
  });

  test("renders folded pagination with ellipses and buildPaginationHref links on all 4 views", async () => {
    const site = createTestSite();
    const homePage = themeShiue.pages.Home;
    const categoryDetailPage = themeShiue.pages.CategoryDetail;
    const tagDetailPage = themeShiue.pages.TagDetail;
    const momentsPage = themeShiue.pages.Moments;
    if (!homePage || !categoryDetailPage || !tagDetailPage || !momentsPage) {
      throw new Error("Required pages missing");
    }

    const cases = [
      {
        name: "Home",
        html: await renderHtmlDocument(
          homePage({
            model: { site, entries: [makeEntry(1)], total: 100, page: 5, pageSize: 10 },
            slots: {},
            render: { origin: "https://rin.example", pathname: "/page/5" },
          }),
        ),
        expectedPrev: 'href="/page/4"',
        expectedNext: 'href="/page/6"',
        expectedFirst: 'href="/"',
        expectedLast: 'href="/page/10"',
      },
      {
        name: "CategoryDetail",
        html: await renderHtmlDocument(
          categoryDetailPage({
            model: {
              site,
              category: {
                id: 1,
                slug: "notes",
                name: "Notes",
                description: "",
                parentId: null,
                sortOrder: 0,
                postCount: 100,
              },
              ancestors: [],
              children: [],
              entries: [makeEntry(1)],
              total: 100,
              page: 5,
              pageSize: 10,
            },
            slots: {},
            render: { origin: "https://rin.example", pathname: "/categories/notes/page/5" },
          }),
        ),
        expectedPrev: 'href="/categories/notes/page/4"',
        expectedNext: 'href="/categories/notes/page/6"',
        expectedFirst: 'href="/categories/notes"',
        expectedLast: 'href="/categories/notes/page/10"',
      },
      {
        name: "TagDetail",
        html: await renderHtmlDocument(
          tagDetailPage({
            model: {
              site,
              tagName: "Tech",
              tagSlug: "tech",
              entries: [makeEntry(1)],
              total: 100,
              page: 5,
              pageSize: 10,
            },
            slots: {},
            render: { origin: "https://rin.example", pathname: "/tags/tech/page/5" },
          }),
        ),
        expectedPrev: 'href="/tags/tech/page/4"',
        expectedNext: 'href="/tags/tech/page/6"',
        expectedFirst: 'href="/tags/tech"',
        expectedLast: 'href="/tags/tech/page/10"',
      },
      {
        name: "Moments",
        html: await renderHtmlDocument(
          momentsPage({
            model: { site, moments: [makeMoment(1)], total: 100, page: 5, pageSize: 10 },
            slots: {},
            render: { origin: "https://rin.example", pathname: "/moments/page/5" },
          }),
        ),
        expectedPrev: 'href="/moments/page/4"',
        expectedNext: 'href="/moments/page/6"',
        expectedFirst: 'href="/moments"',
        expectedLast: 'href="/moments/page/10"',
      },
    ];

    for (const c of cases) {
      expect(c.html, c.name).toContain("shiue-page-ellipsis");
      expect(c.html, c.name).toContain(c.expectedPrev);
      expect(c.html, c.name).toContain(c.expectedNext);
      expect(c.html, c.name).toContain(c.expectedFirst);
      expect(c.html, c.name).toContain(c.expectedLast);
      expect(c.html, c.name).toContain('aria-current="page">5</span>');
      expect(c.html.match(/class="shiue-page-ellipsis"/g)?.length, c.name).toBe(2);
    }
  });
});
