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

async function renderNavHtml(
  navItems: ExtendedNavItem[],
  locale: SupportedLocale = "en",
): Promise<string> {
  const homePage = themeShiue.pages.Home;
  if (!homePage) throw new Error("Home page missing");
  const html = await renderHtmlDocument(
    homePage({
      model: {
        site: createTestSite(navItems, locale),
        entries: [],
        total: 0,
        page: 1,
        pageSize: 10,
      },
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
    expect(navHtml).not.toContain("aria-haspopup");
    expect(navHtml).not.toContain('role="menu"');
    expect(navHtml).not.toContain('role="menuitem"');
    expect(navHtml).toContain('aria-expanded="false"');
    expect(navHtml).toContain('aria-controls="shiue-nav-menu-1"');
    expect(navHtml).toContain('aria-controls="shiue-nav-more-menu"');
    expect(navHtml).toContain('class="shiue-nav-menu" hidden');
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

  test("honors iconOnly for desktop dropdown children and folded items while resetting mobile layout", async () => {
    const svg = '<svg viewBox="0 0 16 16"></svg>';
    const navHtml = await renderNavHtml([
      {
        label: "Mixed",
        href: "/mixed",
        children: [
          {
            label: "GitHub",
            href: "https://github.com/openRin/Rin",
            external: true,
            iconSvg: svg,
            iconOnly: true,
            tooltip: "Source Code",
          },
          {
            label: "Docs",
            href: "/docs",
            iconUrl: "https://cdn.example/docs.svg",
            iconOnly: true,
          },
          { label: "No Icon", href: "/no-icon", iconOnly: true },
          { label: "Text", href: "/text" },
        ],
      },
      {
        label: "All Icons",
        href: "/icons",
        children: [
          { label: "RSS", href: "/rss.xml", iconSvg: svg, iconOnly: true },
          {
            label: "Mail",
            href: "mailto:hi@example.com",
            iconUrl: "https://cdn.example/mail.svg",
            iconOnly: true,
          },
        ],
      },
      {
        label: "Folded Icon",
        href: "/folded-icon",
        folded: true,
        iconSvg: svg,
        iconOnly: true,
      },
    ]);

    const mixedMenu = navHtml.match(/<div id="shiue-nav-menu-0"[^>]*>[\s\S]*?<\/div>/)?.[0] ?? "";
    expect(mixedMenu).toContain('class="shiue-nav-menu"');
    expect(mixedMenu).not.toContain("is-icon-only-menu");
    expect(mixedMenu).toContain('class="shiue-nav-menu-item is-icon-only"');
    expect(mixedMenu).toContain('aria-label="GitHub"');
    expect(mixedMenu).toContain('title="Source Code"');
    expect(mixedMenu).toContain('data-rin-menu-tooltip="Source Code"');
    expect(mixedMenu).toContain('<span class="rin-nav-label-sr">GitHub</span>');
    expect(mixedMenu).toContain('aria-label="Docs"');
    expect(mixedMenu).toContain('title="Docs"');
    expect(mixedMenu).toContain('data-rin-menu-tooltip="Docs"');
    expect(mixedMenu).toContain('<span class="rin-nav-label-sr">Docs</span>');
    expect(mixedMenu).not.toContain("data-rin-tooltip=");
    expect(mixedMenu).toMatch(/<a href="\/no-icon" class="shiue-nav-menu-item">No Icon<\/a>/);
    expect(mixedMenu).not.toContain('aria-label="No Icon"');

    const allIconMenu = navHtml.match(/<div id="shiue-nav-menu-1"[^>]*>[\s\S]*?<\/div>/)?.[0] ?? "";
    expect(allIconMenu).toContain('class="shiue-nav-menu is-icon-only-menu"');
    expect(allIconMenu).toContain('aria-label="RSS"');
    expect(allIconMenu).toContain('aria-label="Mail"');

    const foldedSlot =
      navHtml.match(/<div class="shiue-nav-folded-slot"[^>]*>[\s\S]*?<\/div>/)?.[0] ?? "";
    expect(foldedSlot).toContain('href="/folded-icon"');
    expect(foldedSlot).toContain('class="shiue-nav-menu-item is-icon-only"');
    expect(foldedSlot).toContain('<span class="rin-nav-label-sr">Folded Icon</span>');

    const headerLess = readFileSync(resolve(import.meta.dir, "../styles/_header.less"), "utf8");
    const responsiveLess = readFileSync(
      resolve(import.meta.dir, "../styles/_responsive.less"),
      "utf8",
    );
    expect(headerLess).toContain(".shiue-nav-menu.is-icon-only-menu");
    expect(headerLess).toContain(".shiue-nav-menu-item.is-icon-only");
    expect(headerLess).toContain("flex-wrap: wrap;");
    expect(headerLess).toContain("width: 34px;");
    expect(headerLess).toContain(".shiue-nav-tooltip");
    expect(responsiveLess).toContain(
      ".shiue-header .shiue-nav-dropdown > .shiue-nav-menu.is-icon-only-menu",
    );
    expect(responsiveLess).toContain(".shiue-header .shiue-nav-menu-item.is-icon-only");
    expect(responsiveLess).toContain(".shiue-nav-tooltip { display: none !important; }");
    expect(() => new Function(HEADER_ENHANCE_SCRIPT)).not.toThrow();
    expect(HEADER_ENHANCE_SCRIPT).toContain("data-rin-menu-tooltip");
  });

  test("flattens groups and exposes folded items on mobile CSS without left borders", () => {
    const headerLess = readFileSync(resolve(import.meta.dir, "../styles/_header.less"), "utf8");
    const responsiveLess = readFileSync(
      resolve(import.meta.dir, "../styles/_responsive.less"),
      "utf8",
    );
    const a11yLess = readFileSync(resolve(import.meta.dir, "../styles/_a11y.less"), "utf8");
    const tokensLess = readFileSync(resolve(import.meta.dir, "../styles/_tokens.less"), "utf8");

    // Flex overflow layout on desktop
    expect(headerLess).toContain("flex: 1 1 auto;");
    expect(headerLess).toContain("justify-content: flex-end;");
    expect(headerLess).toContain("min-width: 0;");
    expect(headerLess).toContain("max-height: 70vh;");
    expect(headerLess).toContain("overflow-y: auto;");
    expect(headerLess).toContain(".shiue-nav [hidden]");
    // Tooltip suppressed while dropdown is open & focus ring inset inside scrollable menu
    expect(headerLess).toContain(
      '.shiue-nav-trigger[data-rin-tooltip]:not([aria-expanded="true"]):hover::after',
    );
    expect(headerLess).toContain(
      '.shiue-nav-trigger[data-rin-tooltip][aria-expanded="true"]::after',
    );
    expect(headerLess).toContain(".shiue-nav-menu-item:focus-visible { outline-offset: -2px; }");
    // Reduced motion covers nav trigger active & nav transitions
    expect(a11yLess).toContain(".shiue-nav-trigger:active");
    expect(a11yLess).toContain(".shiue-nav-chevron");
    // Unused --shiue-footer-text removed
    expect(tokensLess).not.toContain("--shiue-footer-text");
    expect(a11yLess).not.toContain("--shiue-footer-text");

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

  test("disclosure script closes on outside-dropdown click/focusout, returns focus on Escape, and batches ResizeObserver via rAF", () => {
    const docListeners = new Map<string, Array<(e: unknown) => void>>();
    const hdrListeners = new Map<string, Array<(e: unknown) => void>>();
    const navListeners = new Map<string, Array<(e: unknown) => void>>();
    const rafQueue: Array<() => void> = [];
    const roCallbacks: Array<() => void> = [];
    let roCalls = 0;
    let layoutReads = 0;

    class FakeElement {
      tagName: string;
      classes = new Set<string>();
      attrs = new Map<string, string>();
      hidden = false;
      inert = false;
      dataset: Record<string, string> = {};
      children: FakeElement[] = [];
      parent: FakeElement | null = null;
      focusCalls = 0;
      clientWidth = 1000;
      scrollWidth = 100;
      constructor(tagName: string, className = "") {
        this.tagName = tagName;
        for (const c of className.split(/\s+/).filter(Boolean)) this.classes.add(c);
      }
      classList = {
        add: (...names: string[]) => {
          for (const n of names) this.classes.add(n);
        },
        remove: (...names: string[]) => {
          for (const n of names) this.classes.delete(n);
        },
        contains: (name: string) => this.classes.has(name),
        toggle: (name: string, force?: boolean) => {
          const next = force === undefined ? !this.classes.has(name) : force;
          if (next) this.classes.add(name);
          else this.classes.delete(name);
          return next;
        },
      };
      appendChild(el: FakeElement) {
        el.parent = this;
        this.children.push(el);
        return el;
      }
      replaceChildren(...els: FakeElement[]) {
        this.children = [];
        for (const el of els) this.appendChild(el);
      }
      setAttribute(k: string, v: string) {
        this.attrs.set(k, v);
      }
      getAttribute(k: string) {
        return this.attrs.get(k) ?? null;
      }
      hasAttribute(k: string) {
        return this.attrs.has(k);
      }
      removeAttribute(k: string) {
        this.attrs.delete(k);
      }
      contains(target: unknown): boolean {
        if (!target || !(target instanceof FakeElement)) return false;
        let cur: FakeElement | null = target;
        while (cur) {
          if (cur === this) return true;
          cur = cur.parent;
        }
        return false;
      }
      closest(sel: string): FakeElement | null {
        let cur: FakeElement | null = this;
        while (cur) {
          if (sel.startsWith(".") && cur.classes.has(sel.slice(1))) return cur;
          if (sel === "a" && cur.tagName === "A") return cur;
          cur = cur.parent;
        }
        return null;
      }
      querySelector(sel: string): FakeElement | null {
        return this.querySelectorAll(sel)[0] ?? null;
      }
      querySelectorAll(sel: string): FakeElement[] {
        const direct = sel.startsWith(":scope > ");
        const token = direct ? sel.slice(":scope > ".length) : sel;
        const match = (el: FakeElement): boolean => {
          if (token === '.shiue-nav-trigger[aria-expanded="true"]') {
            return (
              el.classes.has("shiue-nav-trigger") && el.getAttribute("aria-expanded") === "true"
            );
          }
          if (token === '[aria-current="page"]') return el.getAttribute("aria-current") === "page";
          if (token.startsWith("[") && token.endsWith("]"))
            return el.hasAttribute(token.slice(1, -1));
          if (token.startsWith(".")) return el.classes.has(token.slice(1));
          return el.tagName.toLowerCase() === token.toLowerCase();
        };
        const out: FakeElement[] = [];
        const walk = (el: FakeElement, recurse: boolean) => {
          for (const child of el.children) {
            if (match(child)) out.push(child);
            if (recurse) walk(child, true);
          }
        };
        walk(this, !direct);
        return out;
      }
      getBoundingClientRect() {
        layoutReads++;
        return { width: 80, height: 32 };
      }
      cloneNode() {
        const copy = new FakeElement(this.tagName);
        copy.classes = new Set(this.classes);
        copy.attrs = new Map(this.attrs);
        return copy;
      }
      focus() {
        this.focusCalls++;
      }
      addEventListener(type: string, fn: (e: unknown) => void) {
        const map = this === hdr ? hdrListeners : this === nav ? navListeners : null;
        if (!map) return;
        const list = map.get(type) ?? [];
        list.push(fn);
        map.set(type, list);
      }
    }

    const hdr = new FakeElement("HEADER", "shiue-header");
    const brand = hdr.appendChild(new FakeElement("DIV", "shiue-brand"));
    brand.appendChild(new FakeElement("A", "shiue-site-name"));
    const toggle = hdr.appendChild(new FakeElement("BUTTON", "shiue-nav-toggle"));
    toggle.setAttribute("aria-expanded", "false");
    const nav = hdr.appendChild(new FakeElement("NAV", "shiue-nav"));
    const dd = nav.appendChild(new FakeElement("DIV", "shiue-nav-dropdown"));
    dd.setAttribute("data-rin-nav-item", "");
    dd.setAttribute("data-rin-nav-group", "");
    const trigger = dd.appendChild(new FakeElement("BUTTON", "shiue-nav-trigger"));
    trigger.setAttribute("aria-expanded", "false");
    const menu = dd.appendChild(new FakeElement("DIV", "shiue-nav-menu"));
    menu.hidden = true;
    const menuItem = menu.appendChild(new FakeElement("A", "shiue-nav-menu-item"));
    const adjacentLink = nav.appendChild(new FakeElement("A"));
    const more = nav.appendChild(new FakeElement("DIV", "shiue-nav-dropdown shiue-nav-more"));
    more.setAttribute("data-rin-nav-more", "");
    more.appendChild(new FakeElement("BUTTON", "shiue-nav-trigger"));
    const moreMenu = more.appendChild(new FakeElement("DIV", "shiue-nav-menu"));
    moreMenu
      .appendChild(new FakeElement("DIV", "shiue-nav-auto-slot"))
      .setAttribute("data-rin-nav-auto-slot", "");

    const fakeDoc = {
      activeElement: menuItem,
      hasFocus: () => true,
      querySelector: (sel: string) => (sel === ".shiue-header" ? hdr : null),
      createElement: (tag: string) => new FakeElement(tag.toUpperCase()),
      addEventListener: (type: string, fn: (e: unknown) => void) => {
        const list = docListeners.get(type) ?? [];
        list.push(fn);
        docListeners.set(type, list);
      },
    };
    const fakeWin = {
      scrollY: 0,
      matchMedia: () => ({ matches: false, addEventListener: () => {} }),
      addEventListener: () => {},
      ResizeObserver: class {
        constructor(cb: () => void) {
          roCallbacks.push(cb);
        }
        observe() {}
      },
    };

    const run = new Function(
      "document",
      "window",
      "Element",
      "ResizeObserver",
      "requestAnimationFrame",
      "getComputedStyle",
      HEADER_ENHANCE_SCRIPT,
    );
    run(
      fakeDoc,
      fakeWin,
      FakeElement,
      fakeWin.ResizeObserver,
      (cb: () => void) => {
        rafQueue.push(cb);
        return rafQueue.length;
      },
      () => {
        layoutReads++;
        return {
          paddingLeft: "0",
          paddingRight: "0",
          gap: "8",
          columnGap: "8",
          marginLeft: "0",
          visibility: "visible",
        };
      },
    );

    const emit = (map: Map<string, Array<(e: unknown) => void>>, type: string, evt: unknown) => {
      for (const fn of map.get(type) ?? []) fn(evt);
    };

    // Open disclosure dropdown
    emit(navListeners, "click", { target: trigger });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(menu.hidden).toBe(false);

    // Click adjacent link inside <nav> (outside dropdown) closes it
    emit(docListeners, "click", { target: adjacentLink });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(menu.hidden).toBe(true);

    // Re-open, then Tab focus-out to adjacent link inside <nav> closes it
    emit(navListeners, "click", { target: trigger });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    emit(hdrListeners, "focusout", { target: menuItem, relatedTarget: adjacentLink });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(menu.hidden).toBe(true);

    // Re-open, then Escape closes it and returns focus to trigger
    emit(navListeners, "click", { target: trigger });
    let prevented = false;
    emit(docListeners, "keydown", {
      key: "Escape",
      preventDefault: () => {
        prevented = true;
      },
    });
    expect(prevented).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.focusCalls).toBe(1);

    // ResizeObserver batches multiple events into a single rAF frame
    const readsBefore = layoutReads;
    hdr.clientWidth = 900;
    for (const cb of roCallbacks) {
      roCalls++;
      cb();
    }
    for (const cb of roCallbacks) {
      roCalls++;
      cb();
    }
    expect(roCalls).toBe(2);
    expect(layoutReads).toBe(readsBefore);
    expect(rafQueue).toHaveLength(1);
    rafQueue.shift()?.();
    expect(layoutReads).toBeGreaterThan(readsBefore);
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

    const navScriptSrc = readFileSync(
      resolve(import.meta.dir, "../components/ShiueNavScript.ts"),
      "utf8",
    );
    const themeScriptSrc = readFileSync(
      resolve(import.meta.dir, "../components/ShiueThemeScript.ts"),
      "utf8",
    );
    const headerSrc = readFileSync(
      resolve(import.meta.dir, "../components/ShiueHeader.tsx"),
      "utf8",
    );
    for (const src of [navScriptSrc, themeScriptSrc, headerSrc]) {
      expect(src).not.toMatch(/\binnerHTML\b|\bouterHTML\b|\binsertAdjacentHTML\b/);
    }
    expect(headerSrc).not.toMatch(/:\s*any\b|\bas\s+any\b/);
  });
});
