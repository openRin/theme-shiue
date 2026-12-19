import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createTranslator } from "@openrin/i18n";
import {
  renderHtmlDocument,
  resolveThemeSettings,
  type ThemeSiteViewModel,
} from "@openrin/theme-sdk";
import { PostCard } from "../components/PostCard.tsx";
import { themeShiueSettingsSchema } from "../index.ts";
import type { EntrySummaryDTO } from "../types.ts";

const SAMPLE_BLURHASH = "LEHV6nWB2yk8pyo0adR*.7kCMdnj";

type SiteWithBlurhash = ThemeSiteViewModel & { blurhashEnabled?: boolean };
type EntryWithBlurhash = EntrySummaryDTO & { coverBlurhash?: string | null };

function createTestSite(blurhashEnabled?: boolean): SiteWithBlurhash {
  const base: SiteWithBlurhash = {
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
    themeSettings: resolveThemeSettings(themeShiueSettingsSchema, {}),
    t: createTranslator("en"),
  };
  if (blurhashEnabled !== undefined) {
    base.blurhashEnabled = blurhashEnabled;
  }
  return base;
}

function createTestEntry(coverBlurhash?: string | null): EntryWithBlurhash {
  const base: EntryWithBlurhash = {
    id: 1,
    slug: "blurhash-post",
    type: "post",
    status: "published",
    pinned: false,
    listed: true,
    coverImage: "/blob/uploads/cover.png",
    publishedAt: "2026-12-19T00:00:00Z",
    updatedAt: "2026-12-19T00:00:00Z",
    author: { id: 1, username: "xeu", displayName: "Xeu", avatarUrl: null },
    tags: [],
    category: null,
    locale: "en",
    requestedLocale: "en",
    isFallbackLocale: false,
    availableLocales: ["en"],
    title: "BlurHash Post",
    summary: "Summary",
    aiSummary: null,
    readingTimeMinutes: 2,
  };
  if (coverBlurhash !== undefined) {
    base.coverBlurhash = coverBlurhash;
  }
  return base;
}

async function renderCardHtml(site: SiteWithBlurhash, entry: EntryWithBlurhash): Promise<string> {
  return renderHtmlDocument(<PostCard entry={entry} site={site} />);
}

describe("@openrin/theme-shiue BlurHash cover cards", () => {
  test("emits data-rin-blurhash and cover mode when coverBlurhash is set and blurhashEnabled is true", async () => {
    const html = await renderCardHtml(createTestSite(true), createTestEntry(SAMPLE_BLURHASH));
    const imgTag = html.match(/<img\b[^>]*>/)?.[0] ?? "";
    expect(imgTag).toContain(`data-rin-blurhash="${SAMPLE_BLURHASH}"`);
    expect(imgTag).toContain('data-rin-blurhash-mode="cover"');
  });

  test("emits data-rin-blurhash and cover mode when blurhashEnabled is omitted", async () => {
    const html = await renderCardHtml(createTestSite(undefined), createTestEntry(SAMPLE_BLURHASH));
    const imgTag = html.match(/<img\b[^>]*>/)?.[0] ?? "";
    expect(imgTag).toContain(`data-rin-blurhash="${SAMPLE_BLURHASH}"`);
    expect(imgTag).toContain('data-rin-blurhash-mode="cover"');
  });

  test("omits BlurHash attributes when blurhashEnabled is false", async () => {
    const html = await renderCardHtml(createTestSite(false), createTestEntry(SAMPLE_BLURHASH));
    const imgTag = html.match(/<img\b[^>]*>/)?.[0] ?? "";
    expect(imgTag).toContain('src="/blob/uploads/cover.png"');
    expect(imgTag).not.toContain("data-rin-blurhash");
    expect(imgTag).not.toContain("data-rin-blurhash-mode");
  });

  test("omits BlurHash attributes when coverBlurhash is empty, whitespace, null, or omitted", async () => {
    for (const value of ["", "   ", null, undefined]) {
      const html = await renderCardHtml(createTestSite(true), createTestEntry(value));
      const imgTag = html.match(/<img\b[^>]*>/)?.[0] ?? "";
      expect(imgTag).toContain('src="/blob/uploads/cover.png"');
      expect(imgTag).not.toContain("data-rin-blurhash");
      expect(imgTag).not.toContain("data-rin-blurhash-mode");
    }
  });

  test("ensures .shiue-card-cover establishes a positioned containing block for cover overlay", () => {
    const homeLess = readFileSync(resolve(import.meta.dir, "../styles/_home.less"), "utf8");
    const coverRule = homeLess.match(/\.shiue-card-cover\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(coverRule).toContain("position: relative;");
    expect(coverRule).toContain("overflow: hidden;");
  });
});
