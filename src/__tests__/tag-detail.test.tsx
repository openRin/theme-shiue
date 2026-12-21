import { describe, expect, test } from "bun:test";
import { createTranslator } from "@openrin/i18n";
import { renderHtmlDocument } from "@openrin/jsx";
import themeShiue from "../index.ts";
import type { EntrySummaryDTO } from "../types.ts";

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

describe("theme-shiue TagDetail pagination", () => {
  test("renders total count and numbered pagination links", async () => {
    const baseT = createTranslator("en");
    const t = (key: string, params?: Record<string, string | number>) => {
      if (key === "archive.postCount") return `${params?.count ?? 0} posts`;
      return baseT(key as never, params);
    };
    const site = {
      siteName: "Shiue",
      siteDescription: "",
      siteAvatar: "",
      siteFavicon: "",
      locale: "en" as const,
      defaultLocale: "en" as const,
      enabledLocales: ["en" as const],
      i18n: {
        defaultLocale: "en" as const,
        enabledLocales: ["en" as const],
        showUntranslatedInList: false,
      },
      modules: {},
      themeSettings: {},
      navItems: [],
      localeLinks: [],
      t,
      initialized: true,
      embeddedAdminEnabled: false,
      footerHtml: "",
      siteHead: "",
      pageSize: 10,
      cacheEpoch: 1,
    };

    const tagDetailPage = themeShiue.pages.TagDetail;
    if (!tagDetailPage) throw new Error("TagDetail page missing");
    const html = await renderHtmlDocument(
      tagDetailPage({
        model: {
          site: site as never,
          tagName: "Tech",
          tagSlug: "tech",
          entries: [makeEntry(11), makeEntry(12)],
          total: 25,
          page: 2,
          pageSize: 10,
        },
        slots: {},
        render: { origin: "https://shiue.example", pathname: "/tags/tech/page/2" },
      }),
    );

    expect(html).toContain("shiue-pagination");
    expect(html).toContain('href="/tags/tech"');
    expect(html).toContain('aria-current="page">2</span>');
    expect(html).toContain('href="/tags/tech/page/3"');
    expect(html).toContain("25");
  });
});
