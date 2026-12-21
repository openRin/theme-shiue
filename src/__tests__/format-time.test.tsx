import { describe, expect, test } from "bun:test";
import { createTranslator } from "@openrin/i18n";
import { renderHtmlDocument } from "@openrin/jsx";
import { PostCard } from "../components/PostCard.tsx";
import themeShiue from "../index.ts";
import { formatDateInTz, formatDateTimeInTz, resolveSiteTimeZone } from "../lib/format-time.ts";
import type { EntryDetailDTO, MomentDTO } from "../types.ts";

function makeSite(locale: "zh-CN" | "zh-TW" | "ja" | "en", timezone?: string) {
  return {
    siteName: "Shiue",
    siteDescription: "",
    siteAvatar: "",
    siteFavicon: "",
    locale,
    defaultLocale: locale,
    enabledLocales: [locale],
    ...(timezone !== undefined ? { timezone } : {}),
    modules: { moments: true, tags: true },
    themeSettings: {},
    navItems: [],
    localeLinks: [],
    t: createTranslator(locale),
    initialized: true,
    embeddedAdminEnabled: false,
  };
}

function makeEntry(overrides: Partial<EntryDetailDTO> = {}): EntryDetailDTO {
  return {
    id: 1,
    slug: "midnight-rollover",
    type: "post",
    status: "published",
    pinned: false,
    listed: true,
    coverImage: null,
    publishedAt: "2026-12-19T16:30:00.000Z",
    updatedAt: "2026-12-19T16:30:00.000Z",
    author: { id: 1, username: "xeu", displayName: "Xeu", avatarUrl: null },
    tags: [],
    locale: "zh-CN",
    requestedLocale: "zh-CN",
    isFallbackLocale: false,
    availableLocales: ["zh-CN"],
    title: "Midnight Rollover",
    summary: "Summary",
    aiSummary: null,
    readingTimeMinutes: 1,
    contentMd: "body",
    renderedHtml: "<p>body</p>",
    toc: [],
    features: { hasCode: false, hasMath: false, hasMermaid: false, hasImages: false },
    renderVersion: 2,
    renderMode: "browser-full",
    ...overrides,
  };
}

describe("format-time helper", () => {
  test("resolves locale defaults and explicit site.timezone override", () => {
    expect(resolveSiteTimeZone({ locale: "zh-CN" })).toBe("Asia/Shanghai");
    expect(resolveSiteTimeZone({ locale: "zh-TW" })).toBe("Asia/Taipei");
    expect(resolveSiteTimeZone({ locale: "ja" })).toBe("Asia/Tokyo");
    expect(resolveSiteTimeZone({ locale: "en" })).toBe("UTC");
    expect(resolveSiteTimeZone({ locale: "en", timezone: "Asia/Shanghai" } as never)).toBe(
      "Asia/Shanghai",
    );
    expect(resolveSiteTimeZone({ locale: "zh-CN", timezone: "Invalid/Zone" } as never)).toBe(
      "Asia/Shanghai",
    );
    expect(resolveSiteTimeZone({ locale: "zh-CN", timezone: "   " } as never)).toBe(
      "Asia/Shanghai",
    );
  });

  test("handles Asia/Shanghai midnight rollover, SQLite UTC strings, and 24->00 hour guard", () => {
    expect(formatDateTimeInTz("2026-12-19T16:30:00.000Z", "Asia/Shanghai")).toBe(
      "2026-12-20 00:30",
    );
    expect(formatDateInTz("2026-12-19T16:30:00.000Z", "Asia/Shanghai")).toBe("2026-12-20");
    expect(formatDateTimeInTz("2026-12-19 16:30:00", "Asia/Shanghai")).toBe("2026-12-20 00:30");
    expect(formatDateTimeInTz("2026-12-19T16:00:00.000Z", "Asia/Shanghai")).toBe(
      "2026-12-20 00:00",
    );
    expect(formatDateTimeInTz("2026-12-19T16:30:00.000Z", "UTC")).toBe("2026-12-19 16:30");
    expect(formatDateInTz("2026-12-19T16:30:00.000Z", "UTC")).toBe("2026-12-19");
    expect(formatDateTimeInTz("not-a-date", "Asia/Shanghai")).toBe("not-a-date");
    expect(formatDateInTz("2026-12-19T16:30:00.000Z", "Invalid/Zone")).toBe("2026-12-19");
  });

  test("keeps bounded formatter cache safe across >32 distinct timezones", () => {
    const zones = Intl.supportedValuesOf("timeZone").slice(0, 40);
    for (const tz of zones) {
      expect(formatDateInTz("2026-12-19T16:30:00.000Z", tz)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe("theme-shiue timezone formatting in SSR", () => {
  const moment: MomentDTO = {
    id: 1,
    authorId: 1,
    authorName: "Alice",
    authorAvatar: null,
    contentMd: "Midnight note",
    renderedHtml: "<p>Midnight note</p>",
    media: [],
    createdAt: "2026-12-19T16:30:00.000Z",
    updatedAt: "2026-12-19T16:30:00.000Z",
  };

  test("Moments formats createdAt in site timezone and preserves raw ISO datetime", async () => {
    const momentsPage = themeShiue.pages.Moments;
    if (!momentsPage) throw new Error("Moments page missing");
    const zhHtml = await renderHtmlDocument(
      momentsPage({
        model: {
          site: makeSite("zh-CN") as never,
          moments: [moment],
          total: 1,
          page: 1,
          pageSize: 20,
        },
        slots: {},
        render: { origin: "https://shiue.example", pathname: "/moments" },
      }),
    );
    expect(zhHtml).toContain('datetime="2026-12-19T16:30:00.000Z"');
    expect(zhHtml).toContain("2026-12-20 00:30");

    const overrideHtml = await renderHtmlDocument(
      momentsPage({
        model: {
          site: makeSite("zh-CN", "America/New_York") as never,
          moments: [moment],
          total: 1,
          page: 1,
          pageSize: 20,
        },
        slots: {},
        render: { origin: "https://shiue.example", pathname: "/moments" },
      }),
    );
    expect(overrideHtml).toContain('datetime="2026-12-19T16:30:00.000Z"');
    expect(overrideHtml).toContain("2026-12-19 11:30");
  });

  test("PostCard formats date in site timezone and respects explicit timezone override", async () => {
    const entry = makeEntry();
    const zhHtml = await renderHtmlDocument(
      <PostCard entry={entry} site={makeSite("zh-CN") as never} />,
    );
    expect(zhHtml).toContain('datetime="2026-12-19T16:30:00.000Z">2026-12-20</time>');

    const overrideHtml = await renderHtmlDocument(
      <PostCard entry={entry} site={makeSite("zh-CN", "UTC") as never} />,
    );
    expect(overrideHtml).toContain('datetime="2026-12-19T16:30:00.000Z">2026-12-19</time>');
  });

  test("Entry formats publishedDate and updatedDate in site timezone", async () => {
    const entryPage = themeShiue.pages.Entry;
    if (!entryPage) throw new Error("Entry page missing");
    const entry = makeEntry({
      publishedAt: "2026-12-19T16:30:00.000Z",
      updatedAt: "2026-12-20T17:00:00.000Z",
    });
    const zhHtml = await renderHtmlDocument(
      entryPage({
        model: {
          site: makeSite("zh-CN") as never,
          entry,
          stats: { entryId: 1, pv: 0, uv: 0 },
          comments: [],
        },
        slots: {},
        render: { origin: "https://shiue.example", pathname: "/post/midnight-rollover" },
      }),
    );
    expect(zhHtml).toContain('datetime="2026-12-20"');
    expect(zhHtml).toContain('datetime="2026-12-21"');

    const overrideHtml = await renderHtmlDocument(
      entryPage({
        model: {
          site: makeSite("zh-CN", "UTC") as never,
          entry,
          stats: { entryId: 1, pv: 0, uv: 0 },
          comments: [],
        },
        slots: {},
        render: { origin: "https://shiue.example", pathname: "/post/midnight-rollover" },
      }),
    );
    expect(overrideHtml).toContain('datetime="2026-12-19"');
    expect(overrideHtml).toContain('datetime="2026-12-20"');
  });

  test("Archive formats dates in site timezone while keeping raw ISO datetime", async () => {
    const archivePage = themeShiue.pages.Archive;
    if (!archivePage) throw new Error("Archive page missing");
    const entry = makeEntry({
      publishedAt: "2026-12-19T16:30:00.000Z",
      updatedAt: "2026-12-19T16:30:00.000Z",
    });
    const zhHtml = await renderHtmlDocument(
      archivePage({
        model: {
          site: makeSite("zh-CN") as never,
          groups: [{ year: 2026, entries: [entry] }],
        },
        slots: {},
        render: { origin: "https://shiue.example", pathname: "/archive" },
      }),
    );
    expect(zhHtml).toContain('<time datetime="2026-12-19T16:30:00.000Z">12/20</time>');

    const utcHtml = await renderHtmlDocument(
      archivePage({
        model: {
          site: makeSite("zh-CN", "UTC") as never,
          groups: [{ year: 2026, entries: [entry] }],
        },
        slots: {},
        render: { origin: "https://shiue.example", pathname: "/archive" },
      }),
    );
    expect(utcHtml).toContain('<time datetime="2026-12-19T16:30:00.000Z">12/19</time>');
  });
});
