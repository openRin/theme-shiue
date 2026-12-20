import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { SupportedLocale } from "@openrin/contracts/lite";
import { createTranslator } from "@openrin/i18n";
import {
  renderHtmlDocument,
  resolveThemeSettings,
  type ThemeNavItem,
  type ThemeSiteViewModel,
} from "@openrin/theme-sdk";
import { HEADER_ENHANCE_SCRIPT } from "../components/ShiueThemeScript.ts";
import { themeShiue, themeShiueSettingsSchema } from "../index.ts";
import { getShiueLabels } from "../labels.ts";

type ExtendedNavItem = ThemeNavItem & {
  readonly folded?: boolean;
  readonly children?: readonly ThemeNavItem[];
  readonly iconSvg?: string;
  readonly iconUrl?: string;
  readonly iconOnly?: boolean;
  readonly tooltip?: string;
};

function createTestSite(
  navItems: ExtendedNavItem[],
  locale: SupportedLocale = "en",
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
    navItems,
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
    t: createTranslator(locale),
  };
}

async function renderNavHtml(navItems: ExtendedNavItem[], locale: SupportedLocale = "en"): Promise<string> {
  const html = await renderHtmlDocument(
    themeShiue.pages.Home!({
      model: { site: createTestSite(navItems, locale), entries: [], total: 0, page: 1, pageSize: 10 },
      slots: { headerActions: "ACTIONS_SLOT" },
      render: { origin: "https://rin.example", pathname: "/" },
    }),
  );
  return html.match(/<nav id="shiue-site-nav" class="shiue-nav"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
}

describe("@openrin/theme-shiue multi-level nav, Priority+ overflow & fold divider", () => {
  test("provides localized navMore labels across all supported locales", () => {
    expect(getShiueLabels("zh-CN").navMore).toBe("更多");
    expect(getShiueLabels("zh-TW").navMore).toBe("更多");
    expect(getShiueLabels("en").navMore).toBe("More");
    expect(getShiueLabels("ja").navMore).toBe("その他");
  });

  test("renders leaf links, group dropdowns, and keeps More hidden when no items are folded", async () => {
    const navHtml = await renderNavHtml([
      { label: "Home", href: "/", active: true },
      {
        label: "Explore",
        href: "/explore",
        children: [
          { label: "Tags", href: "/tags" },
          { label: "Categories", href: "/categories", external: true },
        ],
      },
      { label: "Empty Group", href: "/empty", children: [] },
    ]);

    expect(navHtml).toContain('href="/"');
    expect(navHtml).toContain('data-rin-nav-item=""');
    expect(navHtml).toContain('data-rin-nav-group=""');
    expect(navHtml).toContain('class="shiue-nav-dropdown"');
    expect(navHtml).toContain('aria-haspopup="menu"');
    expect(navHtml).toContain('aria-expanded="false"');
    expect(navHtml).toContain('class="shiue-nav-menu" role="menu" hidden');
    expect(navHtml).toContain('href="/tags"');
    expect(navHtml).toContain('href="/categories"');
    expect(navHtml).toContain('rel="noopener noreferrer"');
    // Empty children array falls back to a leaf link
    expect(navHtml).toContain('href="/empty"');
    expect(navHtml).toMatch(/<a[^>]*href="\/empty"[^>]*>Empty Group<\/a>/);
    // More container is present for Priority+ auto-overflow, hidden initially
    expect(navHtml).toMatch(/data-rin-nav-more=""[^>]*hidden/);
    expect(navHtml).toContain('data-rin-nav-auto-slot=""');
    expect(navHtml).not.toContain('data-rin-nav-folded-slot=""');
    // Actions remain at the far right after More
    expect(navHtml.indexOf("data-rin-nav-more")).toBeLessThan(navHtml.indexOf("shiue-nav-actions"));
  });

  test("propagates active state to parent group trigger and More trigger when folded item is active", async () => {
    const navHtml = await renderNavHtml([
      {
        label: "Archive",
        href: "/archive",
        children: [
          { label: "Timeline", href: "/timeline", active: true },
          { label: "Tags", href: "/tags" },
        ],
      },
      { label: "About", href: "/about", folded: true, active: true },
      {
        label: "Links",
        href: "/links",
        folded: true,
        children: [
          { label: "Friends", href: "/friends" },
          { label: "RSS", href: "/rss.xml", external: true },
        ],
      },
    ]);

    // Group dropdown marked active because a child is active
    expect(navHtml).toContain('class="shiue-nav-dropdown is-active"');
    expect(navHtml).toContain('class="shiue-nav-trigger is-active"');
    expect(navHtml).toContain('aria-current="true"');
    // More trigger visible and marked active because a folded item is active
    expect(navHtml).toContain('class="shiue-nav-dropdown shiue-nav-more is-active"');
    expect(navHtml).toContain('class="shiue-nav-trigger shiue-nav-more-btn is-active"');
    expect(navHtml).not.toMatch(/data-rin-nav-more=""[^>]*hidden/);
    // Folded leaf and folded group heading + children are SSR-rendered inside folded slot
    expect(navHtml).toContain('data-rin-nav-folded-slot=""');
    expect(navHtml).toContain('data-rin-nav-folded-group=""');
    expect(navHtml).toContain('<div class="shiue-nav-menu-heading">Links</div>');
    expect(navHtml).toContain('href="/about"');
    expect(navHtml).toContain('href="/friends"');
    expect(navHtml).toContain('href="/rss.xml"');
  });

  test("renders icon-only group trigger with accessible label and tooltip", async () => {
    const navHtml = await renderNavHtml(
      [
        {
          label: "Tools",
          href: "/tools",
          iconSvg: '<svg viewBox="0 0 16 16"></svg>',
          iconOnly: true,
          tooltip: "Blog Tools",
          children: [{ label: "Search", href: "/search" }],
        },
      ],
      "zh-CN",
    );

    expect(navHtml).toContain('aria-label="Tools"');
    expect(navHtml).toContain('data-rin-tooltip="Blog Tools"');
    expect(navHtml).toContain('<span class="rin-nav-label-sr">Tools</span>');
    expect(navHtml).toContain("更多");
  });

  test("flattens groups and exposes folded items on mobile CSS without left borders", () => {
    const headerLess = readFileSync(resolve(import.meta.dir, "../styles/_header.less"), "utf8");
    const responsiveLess = readFileSync(resolve(import.meta.dir, "../styles/_responsive.less"), "utf8");

    // Flex overflow layout on desktop
    expect(headerLess).toContain("flex: 1 1 auto;");
    expect(headerLess).toContain("justify-content: flex-end;");
    expect(headerLess).toContain("min-width: 0;");
    expect(headerLess).toContain("max-height: 70vh;");
    expect(headerLess).toContain("overflow-y: auto;");
    expect(headerLess).toContain(".shiue-nav [hidden]");

    // Mobile flattening rules expose all groups & folded items while hiding More trigger/auto-slot
    expect(responsiveLess).toContain(".shiue-header .shiue-nav-more-btn");
    expect(responsiveLess).toContain(".shiue-header .shiue-nav-auto-slot");
    expect(responsiveLess).toContain(".shiue-header .shiue-nav-dropdown > .shiue-nav-menu[hidden]");
    expect(responsiveLess).toContain(".shiue-header .shiue-nav > [data-rin-nav-item][hidden]");
    expect(responsiveLess).toContain(".shiue-nav-folded-slot");

    // Zero left borders across modified styles
    for (const css of [headerLess, responsiveLess]) {
      expect(css).not.toMatch(/border-left/i);
      expect(css).not.toMatch(/border-inline-start/i);
      expect(css).not.toContain('@import "@openrin/ui/styles');
    }
  });

  test("compacts HEADER_ENHANCE_SCRIPT into valid JS without unsafe HTML sinks", () => {
    expect(() => new Function(HEADER_ENHANCE_SCRIPT)).not.toThrow();
    expect(HEADER_ENHANCE_SCRIPT).toContain("data-rin-nav-more");
    expect(HEADER_ENHANCE_SCRIPT).toContain("data-rin-nav-auto-slot");
    expect(HEADER_ENHANCE_SCRIPT).toContain("ResizeObserver");
    expect(HEADER_ENHANCE_SCRIPT).toContain("fonts");
    expect(HEADER_ENHANCE_SCRIPT).toContain("replaceChildren");
    expect(HEADER_ENHANCE_SCRIPT).toContain("cloneNode");
    expect(HEADER_ENHANCE_SCRIPT).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML/);

    const navScriptSrc = readFileSync(resolve(import.meta.dir, "../components/ShiueNavScript.ts"), "utf8");
    const themeScriptSrc = readFileSync(resolve(import.meta.dir, "../components/ShiueThemeScript.ts"), "utf8");
    const headerSrc = readFileSync(resolve(import.meta.dir, "../components/ShiueHeader.tsx"), "utf8");
    for (const src of [navScriptSrc, themeScriptSrc, headerSrc]) {
      expect(src).not.toMatch(/\binnerHTML\b|\bouterHTML\b|\binsertAdjacentHTML\b/);
    }
    expect(headerSrc).not.toMatch(/:\s*any\b|\bas\s+any\b/);
  });
});
