import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createTranslator } from "@openrin/i18n";
import {
  renderHtmlDocument,
  resolveThemeSettings,
  type ThemeSiteViewModel,
} from "@openrin/theme-sdk";
import { themeShiue, themeShiueSettingsSchema } from "../index.ts";

function createTestSite(): ThemeSiteViewModel {
  return {
    siteName: "Shiue Blog",
    siteDescription: "Minimalist waterfall blog",
    siteAvatar: "/avatar.png",
    initialized: true,
    embeddedAdminEnabled: true,
    locale: "en",
    defaultLocale: "en",
    enabledLocales: ["en"],
    localeLinks: [{ locale: "en", label: "English", href: "/friends", active: true }],
    navItems: [{ label: "Friends", href: "/friends", active: true }],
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
}

describe("@openrin/theme-shiue Friends card layout (openRin/Rin#666)", () => {
  test("renders horizontal .shiue-friend-head with sized no-referrer avatar for available and away cards", async () => {
    const friendsPage = themeShiue.pages.Friends;
    if (!friendsPage) throw new Error("Friends page missing");
    const html = await renderHtmlDocument(
      friendsPage({
        model: {
          site: createTestSite(),
          friends: [
            {
              id: 1,
              name: "Alice Blog",
              siteUrl: "https://alice.example",
              avatarUrl: "https://alice.example/avatar.png",
              description: "Notes on design systems and web typography.",
              sortOrder: 0,
              healthStatus: "healthy",
            },
            {
              id: 2,
              name: "Away Site With A Very Long Title",
              siteUrl: "https://away.example",
              avatarUrl: "https://away.example/avatar.png",
              description: "Temporarily offline personal site.",
              sortOrder: 1,
              healthStatus: "unreachable",
            },
          ],
          noticeHtml: "",
        },
        slots: {},
        render: { origin: "https://rin.example", pathname: "/friends" },
      }),
    );

    const headBlocks = html.match(/<div class="shiue-friend-head">[\s\S]*?<\/div>/g) ?? [];
    expect(headBlocks).toHaveLength(2);

    expect(headBlocks[0]).toContain('width="44"');
    expect(headBlocks[0]).toContain('height="44"');
    expect(headBlocks[0]).toContain('loading="lazy"');
    expect(headBlocks[0]).toContain('decoding="async"');
    expect(headBlocks[0]).toContain('referrerpolicy="no-referrer"');
    expect(headBlocks[0]).toContain("<h2>Alice Blog</h2>");

    expect(headBlocks[1]).toContain('referrerpolicy="no-referrer"');
    expect(headBlocks[1]).toContain("<h3>Away Site With A Very Long Title</h3>");

    expect(html).toContain(
      '<p class="shiue-friend-desc">Notes on design systems and web typography.</p>',
    );
    expect(html).toContain('<p class="shiue-friend-desc">Temporarily offline personal site.</p>');
    expect(html).toContain("shiue-friend-card--away");
    expect(html).toContain('class="shiue-friend-status"');
  });

  test("styles .shiue-friend-head as flex row, truncates title, clamps description, and has no left borders", () => {
    const pagesLess = readFileSync(resolve(import.meta.dir, "../styles/_pages.less"), "utf8");
    const headBlock = pagesLess.match(/\.shiue-friend-head\s*\{[\s\S]*?\}/)?.[0] ?? "";
    expect(headBlock).toContain("display: flex;");
    expect(headBlock).toContain("align-items: center;");
    expect(headBlock).toContain("gap: 12px;");
    expect(headBlock).toContain("min-width: 0;");

    const titleBlock =
      pagesLess.match(/\.shiue-friend-card h2,\s*\.shiue-friend-card h3\s*\{[\s\S]*?\}/)?.[0] ?? "";
    expect(titleBlock).toContain("overflow: hidden;");
    expect(titleBlock).toContain("text-overflow: ellipsis;");
    expect(titleBlock).toContain("white-space: nowrap;");

    const descBlock = pagesLess.match(/\.shiue-friend-desc\s*\{[\s\S]*?\}/)?.[0] ?? "";
    expect(descBlock).toContain("display: -webkit-box;");
    expect(descBlock).toContain("-webkit-line-clamp: 2;");
    expect(descBlock).toContain("-webkit-box-orient: vertical;");
    expect(descBlock).toContain("overflow: hidden;");

    expect(pagesLess).not.toMatch(/border-left|border-inline-start/);
    expect(titleBlock).toContain("flex: 1 1 auto;");

    const responsiveLess = readFileSync(
      resolve(import.meta.dir, "../styles/_responsive.less"),
      "utf8",
    );
    expect(responsiveLess).toMatch(
      /@media\s*\(max-width:\s*480px\)\s*\{[\s\S]*?\.shiue-friend-grid\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\);/,
    );
  });
});
