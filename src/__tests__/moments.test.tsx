import { describe, expect, test } from "bun:test";
import { createTranslator } from "@openrin/i18n";
import { renderHtmlDocument } from "@openrin/jsx";
import themeShiue from "../index.ts";
import type { MomentDTO } from "../types.ts";

function makeMoment(id: number, mediaCount: number, avatar: string | null = null): MomentDTO {
  return {
    id,
    authorId: 1,
    authorName: "Alice",
    authorAvatar: avatar,
    contentMd: `Note ${id}`,
    renderedHtml: `<p>Note ${id}</p>`,
    media: Array.from({ length: mediaCount }, (_, idx) => `https://img.example/${id}-${idx}.webp`),
    createdAt: "2026-12-19T08:30:00.000Z",
    updatedAt: "2026-12-19T08:30:00.000Z",
  };
}

describe("theme-shiue Moments WeChat feed & pagination", () => {
  test("renders unified feed card, square-rounded avatar fallback, adaptive media grids, lightbox, prose enhancer, and numbered pagination", async () => {
    const t = createTranslator("en");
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
      modules: { moments: true },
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

    const momentsPage = themeShiue.pages.Moments;
    if (!momentsPage) throw new Error("Moments page missing");
    const html = await renderHtmlDocument(
      momentsPage({
        model: {
          site: site as never,
          moments: [
            makeMoment(1, 1, "https://img.example/avatar.webp"),
            makeMoment(2, 2),
            makeMoment(3, 4),
            makeMoment(4, 3),
          ],
          total: 45,
          page: 2,
          pageSize: 20,
        },
        slots: {},
        render: { origin: "https://shiue.example", pathname: "/moments/page/2" },
      }),
    );

    expect(html).toContain("shiue-moments-feed");
    expect(html).toContain("shiue-moment-item");
    expect(html).toContain('<article class="shiue-moment-item" data-rin-lightbox-group="">');
    expect(html).toContain("shiue-moment-avatar");
    expect(html).toContain("https://img.example/avatar.webp");
    expect(html).toContain("<span>A</span>");
    expect(html).toContain('data-layout="single"');
    expect(html).toContain('data-layout="two"');
    expect(html).toContain('data-layout="three"');
    expect(html).toContain("data-rin-lightbox-target");
    expect(html).toContain("data-rin-prose-enhance");
    expect(html).toContain("shiue-pagination");
    expect(html).toContain('href="/moments"');
    expect(html).toContain('aria-current="page">2</span>');
    expect(html).toContain('href="/moments/page/3"');
  });
});
