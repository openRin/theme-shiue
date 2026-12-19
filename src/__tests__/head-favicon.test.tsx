import { describe, expect, test } from "bun:test";
import { createTranslator } from "@openrin/i18n";
import {
  renderHtmlDocument,
  resolveThemeSettings,
  type ThemeSiteViewModel,
} from "@openrin/theme-sdk";
import { themeShiue, themeShiueSettingsSchema } from "../index.ts";

type SiteWithFaviconVariants = ThemeSiteViewModel & {
  siteFaviconVariants?: {
    sm?: string;
    md?: string;
    apple?: string;
  };
};

function createTestSite(overrides: Partial<SiteWithFaviconVariants> = {}): SiteWithFaviconVariants {
  return {
    siteName: "Shiue Blog",
    siteDescription: "Minimalist waterfall blog",
    siteAvatar: "/avatar.png",
    initialized: true,
    embeddedAdminEnabled: true,
    locale: "en",
    defaultLocale: "en",
    enabledLocales: ["en", "zh-CN", "zh-TW", "ja"],
    localeLinks: [{ locale: "en", label: "en", href: "/", active: true }],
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
    ...overrides,
  };
}

async function renderHead(site: SiteWithFaviconVariants): Promise<string> {
  const html = await renderHtmlDocument(
    themeShiue.pages.Home!({
      model: { site, entries: [], total: 0, page: 1, pageSize: 10 },
      slots: {},
      render: { origin: "https://rin.example", pathname: "/" },
    }),
  );
  return html.match(/<head>[\s\S]*?<\/head>/)?.[0] ?? "";
}

describe("ShiueHead multi-size favicon links", () => {
  test("emits 32x32, 64x64, and 180x180 apple-touch-icon links for non-SVG variants", async () => {
    const head = await renderHead(
      createTestSite({
        siteFavicon: "https://cdn.example/favicon.png",
        siteFaviconVariants: {
          sm: "https://cdn.example/favicon-32.webp?v=1",
          md: "https://cdn.example/favicon-64.png",
          apple: "https://cdn.example/favicon-180.png",
        },
      }),
    );

    expect(head).toContain(
      '<link rel="icon" href="https://cdn.example/favicon-32.webp?v=1" sizes="32x32" type="image/webp"/>',
    );
    expect(head).toContain(
      '<link rel="icon" href="https://cdn.example/favicon-64.png" sizes="64x64" type="image/png"/>',
    );
    expect(head).toContain(
      '<link rel="apple-touch-icon" href="https://cdn.example/favicon-180.png" sizes="180x180"/>',
    );
  });

  test("falls back apple-touch-icon href to faviconHref when apple variant is omitted", async () => {
    const head = await renderHead(
      createTestSite({
        siteFavicon: "https://cdn.example/favicon.png",
        siteFaviconVariants: {
          sm: "https://cdn.example/favicon-32.png",
        },
      }),
    );

    expect(head).toContain(
      '<link rel="icon" href="https://cdn.example/favicon-32.png" sizes="32x32" type="image/png"/>',
    );
    expect(head).not.toContain('sizes="64x64"');
    expect(head).toContain(
      '<link rel="apple-touch-icon" href="https://cdn.example/favicon.png" sizes="180x180"/>',
    );
  });

  test("keeps base icon link when only apple variant is provided", async () => {
    const head = await renderHead(
      createTestSite({
        siteFavicon: "https://cdn.example/favicon.webp",
        siteFaviconVariants: {
          apple: "https://cdn.example/favicon-180.png",
        },
      }),
    );

    expect(head).toContain(
      '<link rel="icon" href="https://cdn.example/favicon.webp" type="image/webp"/>',
    );
    expect(head).toContain(
      '<link rel="apple-touch-icon" href="https://cdn.example/favicon-180.png" sizes="180x180"/>',
    );
  });

  test("excludes variants and emits a single SVG icon link when favicon is SVG", async () => {
    const head = await renderHead(
      createTestSite({
        siteFavicon: "https://cdn.example/favicon.svg?v=2",
        siteFaviconVariants: {
          sm: "https://cdn.example/favicon-32.png",
          md: "https://cdn.example/favicon-64.png",
          apple: "https://cdn.example/favicon-180.png",
        },
      }),
    );

    expect(head).toContain(
      '<link rel="icon" href="https://cdn.example/favicon.svg?v=2" type="image/svg+xml"/>',
    );
    expect(head).not.toContain('sizes="32x32"');
    expect(head).not.toContain('sizes="64x64"');
    expect(head).not.toContain("apple-touch-icon");
  });

  test("falls back to single default or configured favicon link without variants", async () => {
    const defaultHead = await renderHead(createTestSite());
    expect(defaultHead).toContain('<link rel="icon" href="/favicon.png" type="image/png"/>');
    expect(defaultHead).not.toContain("apple-touch-icon");

    const icoHead = await renderHead(
      createTestSite({
        siteFavicon: "/custom.ico",
      }),
    );
    expect(icoHead).toContain('<link rel="icon" href="/custom.ico" type="image/x-icon"/>');
    expect(icoHead).not.toContain('sizes="32x32"');
    expect(icoHead).not.toContain("apple-touch-icon");
  });

  test("ignores whitespace-only variant URLs and falls back cleanly", async () => {
    const head = await renderHead(
      createTestSite({
        siteFavicon: "/favicon.png",
        siteFaviconVariants: {
          sm: "   ",
          md: "",
          apple: " ",
        },
      }),
    );

    expect(head).toContain('<link rel="icon" href="/favicon.png" type="image/png"/>');
    expect(head).not.toContain("apple-touch-icon");
  });
});
