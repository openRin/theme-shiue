import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { BODY_ENHANCE_SCRIPT } from "../components/ShiueThemeScript.ts";

type Listener = (event: unknown) => void;

interface FakeHeading {
  id: string;
  topDoc: number;
  attrs: Map<string, string>;
  focusCalls: Array<unknown>;
  hasAttribute: (name: string) => boolean;
  setAttribute: (name: string, value: string) => void;
  focus: (opts?: unknown) => void;
  closest: (sel: string) => unknown;
  getBoundingClientRect: () => { top: number; bottom: number; height: number };
}

interface FakeLink {
  href: string;
  attrs: Map<string, string>;
  topInList: number;
  bottomInList: number;
  getAttribute: (name: string) => string | null;
  setAttribute: (name: string, value: string) => void;
  removeAttribute: (name: string) => void;
  closest: (sel: string) => unknown;
  getBoundingClientRect: () => { top: number; bottom: number; height: number };
}

function createFakeEnv(options: {
  innerHeight?: number;
  scrollY?: number;
  scrollHeight?: number;
  headerOffsetVar?: string;
  reducedMotion?: boolean;
  mobileOpen?: boolean;
  headings: Array<{ id: string; topDoc: number; href?: string; tabindex?: string }>;
  listClientHeight?: number;
  listScrollHeight?: number;
}) {
  const innerHeight = options.innerHeight ?? 800;
  let scrollY = options.scrollY ?? 0;
  let scrollHeight = options.scrollHeight ?? 20000;
  let proseHeight = 15000;
  let mobileOpen = options.mobileOpen ?? false;
  const mobileShift = 400;

  const scrollCalls: Array<{ top: number; behavior: string }> = [];
  const historyCalls: Array<{ method: string; url: string }> = [];
  const winListeners = new Map<string, Set<Listener>>();
  const docListeners = new Map<string, Set<Listener>>();
  const timers: Array<{ fn: () => void; ms: number; cleared: boolean }> = [];
  let rafQueue: Array<{ fn: () => void; cancelled: boolean }> = [];
  const roCallbacks: Array<() => void> = [];
  let roDisconnected = 0;

  const addL = (map: Map<string, Set<Listener>>, type: string, fn: Listener) => {
    let set = map.get(type);
    if (!set) {
      set = new Set();
      map.set(type, set);
    }
    set.add(fn);
  };
  const remL = (map: Map<string, Set<Listener>>, type: string, fn: Listener) => {
    map.get(type)?.delete(fn);
  };
  const emit = (map: Map<string, Set<Listener>>, type: string, event: unknown) => {
    for (const fn of Array.from(map.get(type) ?? [])) fn(event);
  };

  const prose = {
    getBoundingClientRect: () => ({
      top: 100 - scrollY,
      bottom: 100 + proseHeight - scrollY,
      height: proseHeight,
    }),
  };

  const headingMap = new Map<string, FakeHeading>();
  for (const h of options.headings) {
    const attrs = new Map<string, string>();
    if (h.tabindex !== undefined) attrs.set("tabindex", h.tabindex);
    const focusCalls: Array<unknown> = [];
    const entry: FakeHeading = {
      id: h.id,
      topDoc: h.topDoc,
      attrs,
      focusCalls,
      hasAttribute: (name: string) => attrs.has(name),
      setAttribute: (name: string, value: string) => attrs.set(name, value),
      focus: (opts?: unknown) => focusCalls.push(opts),
      closest: (sel: string) => (sel === ".rin-prose" ? prose : null),
      getBoundingClientRect: () => {
        const extra = mobileOpen ? mobileShift : 0;
        const top = entry.topDoc + extra - scrollY;
        return { top, bottom: top + 32, height: 32 };
      },
    };
    headingMap.set(h.id, entry);
  }

  const tocList = {
    clientHeight: options.listClientHeight ?? 300,
    scrollHeight: options.listScrollHeight ?? 1200,
    scrollTop: 0,
    getBoundingClientRect: () => ({
      top: 100,
      bottom: 100 + (options.listClientHeight ?? 300),
      height: options.listClientHeight ?? 300,
    }),
  };

  const makeLink = (
    h: { id: string; topDoc: number; href?: string },
    idx: number,
    isMobile: boolean,
  ): FakeLink => {
    const attrs = new Map<string, string>();
    const href = h.href ?? `#${h.id}`;
    attrs.set("href", href);
    const link: FakeLink = {
      href,
      attrs,
      topInList: idx * 32,
      bottomInList: idx * 32 + 28,
      getAttribute: (name: string) => attrs.get(name) ?? null,
      setAttribute: (name: string, value: string) => attrs.set(name, value),
      removeAttribute: (name: string) => attrs.delete(name),
      closest: (sel: string) => {
        if (sel.includes(".shiue-desktop-toc a") || sel.includes(".shiue-mobile-toc a"))
          return link;
        if (sel === "details.shiue-mobile-toc") return isMobile ? mobileDetails : null;
        return null;
      },
      getBoundingClientRect: () => {
        const top = 100 + link.topInList - tocList.scrollTop;
        return { top, bottom: top + 28, height: 28 };
      },
    };
    return link;
  };

  const mobileDetails = {
    get open() {
      return mobileOpen;
    },
    set open(v: boolean) {
      mobileOpen = v;
    },
  };

  const desktopLinks = options.headings.map((h, i) => makeLink(h, i, false));
  const mobileLinks = options.headings.map((h, i) => makeLink(h, i, true));

  const desktopToc = {
    querySelector: (sel: string) => (sel === ".shiue-toc-list" ? tocList : null),
    querySelectorAll: (sel: string) => (sel === "a[href^='#']" ? desktopLinks : []),
  };

  const fakeDoc = {
    documentElement: {
      dataset: {} as Record<string, string>,
      classList: {
        toggle: () => false,
        contains: () => false,
        add: () => {},
        remove: () => {},
      },
      get scrollHeight() {
        return scrollHeight;
      },
    },
    getElementById: (id: string) => headingMap.get(id) ?? null,
    querySelector: (sel: string) => {
      if (sel === ".shiue-desktop-toc:not([hidden])") return desktopToc;
      if (sel === ".rin-prose") return prose;
      return null;
    },
    querySelectorAll: () => [],
    addEventListener: (type: string, fn: Listener) => addL(docListeners, type, fn),
    removeEventListener: (type: string, fn: Listener) => remL(docListeners, type, fn),
  };

  const fakeWin = {
    innerHeight,
    get scrollY() {
      return scrollY;
    },
    set scrollY(v: number) {
      scrollY = v;
    },
    location: { hash: "" },
    history: {
      pushState: (_s: unknown, _t: string, url: string) => {
        historyCalls.push({ method: "pushState", url });
        fakeWin.location.hash = url;
      },
      replaceState: (_s: unknown, _t: string, url: string) => {
        historyCalls.push({ method: "replaceState", url });
        fakeWin.location.hash = url;
      },
    },
    matchMedia: (q: string) => ({
      matches: q.includes("reduced-motion") ? Boolean(options.reducedMotion) : false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
    scrollTo: (opts: { top: number; behavior: string }) => {
      scrollCalls.push(opts);
      scrollY = opts.top;
    },
    addEventListener: (type: string, fn: Listener) => addL(winListeners, type, fn),
    removeEventListener: (type: string, fn: Listener) => remL(winListeners, type, fn),
    ResizeObserver: class {
      cb: () => void;
      constructor(cb: () => void) {
        this.cb = cb;
      }
      observe() {
        roCallbacks.push(this.cb);
      }
      disconnect() {
        roDisconnected++;
      }
    },
    MutationObserver: class {
      observe() {}
      disconnect() {}
    },
  };

  const globals = {
    document: fakeDoc,
    window: fakeWin,
    getComputedStyle: () => ({
      getPropertyValue: (name: string) =>
        name === "--header-scroll-offset" ? (options.headerOffsetVar ?? "") : "",
    }),
    requestAnimationFrame: (fn: () => void) => {
      const entry = { fn, cancelled: false };
      rafQueue.push(entry);
      return rafQueue.length;
    },
    cancelAnimationFrame: (id: number) => {
      const entry = rafQueue[id - 1];
      if (entry) entry.cancelled = true;
    },
    setTimeout: (fn: () => void, ms: number) => {
      const entry = { fn, ms, cleared: false };
      timers.push(entry);
      return timers.length;
    },
    clearTimeout: (id: number) => {
      const entry = timers[id - 1];
      if (entry) entry.cleared = true;
    },
    ResizeObserver: fakeWin.ResizeObserver,
    MutationObserver: fakeWin.MutationObserver,
    HTMLElement: class {},
  };

  const run = new Function(...Object.keys(globals), BODY_ENHANCE_SCRIPT);
  run(...Object.values(globals));

  const flushRaf = () => {
    const batch = rafQueue;
    rafQueue = [];
    for (const item of batch) {
      if (!item.cancelled) item.fn();
    }
  };

  return {
    headingMap,
    desktopLinks,
    mobileLinks,
    tocList,
    scrollCalls,
    historyCalls,
    timers,
    getScrollY: () => scrollY,
    setScrollY: (v: number) => {
      scrollY = v;
    },
    setScrollHeight: (v: number) => {
      scrollHeight = v;
    },
    getMobileOpen: () => mobileOpen,
    getRoDisconnected: () => roDisconnected,
    shiftHeadingOnly: (id: string, delta: number) => {
      const h = headingMap.get(id);
      if (!h) throw new Error(`Missing heading: ${id}`);
      h.topDoc += delta;
    },
    shiftHeadingAndProse: (id: string, delta: number) => {
      const h = headingMap.get(id);
      if (!h) throw new Error(`Missing heading: ${id}`);
      h.topDoc += delta;
      proseHeight += delta;
      for (const cb of roCallbacks) cb();
    },
    fireImgLoad: (topDoc: number) => {
      emit(docListeners, "load", {
        target: {
          tagName: "IMG",
          getBoundingClientRect: () => ({
            top: topDoc - scrollY,
            bottom: topDoc - scrollY + 200,
            height: 200,
          }),
        },
      });
    },
    clickLink: (link: FakeLink, extra: Record<string, unknown> = {}) => {
      let prevented = false;
      const event = {
        defaultPrevented: false,
        button: 0,
        metaKey: false,
        ctrlKey: false,
        shiftKey: false,
        altKey: false,
        target: link,
        preventDefault: () => {
          prevented = true;
        },
        ...extra,
      };
      emit(docListeners, "click", event);
      return prevented;
    },
    emitUserIntent: (type: "wheel" | "touchstart" | "pointerdown" | "keydown") => {
      emit(winListeners, type, {});
    },
    emitScroll: () => {
      emit(winListeners, "scroll", {});
      flushRaf();
    },
    flushRaf,
    runTimers: () => {
      for (const t of timers) {
        if (!t.cleared) t.fn();
      }
    },
  };
}

describe("@openrin/theme-shiue TOC long-article jumps (openRin/Rin#679)", () => {
  test("BODY_ENHANCE_SCRIPT is syntactically valid and _prose.less includes h5/h6 scroll-margin-top", () => {
    expect(() => new Function(BODY_ENHANCE_SCRIPT)).not.toThrow();

    const proseLess = readFileSync(resolve(import.meta.dir, "../styles/_prose.less"), "utf8");
    const headingBlock = proseLess.match(/\.shiue-prose h1[\s\S]*?\{[\s\S]*?\}/)?.[0] ?? "";
    expect(headingBlock).toContain(".shiue-prose h5");
    expect(headingBlock).toContain(".shiue-prose h6");
    expect(headingBlock).toContain("scroll-margin-top: 96px;");
  });

  test("uses auto scroll for long jumps, smooth for short jumps, and honors reduced-motion and custom offset", () => {
    const env = createFakeEnv({
      innerHeight: 800,
      headerOffsetVar: "120px",
      headings: [
        { id: "near", topDoc: 600 },
        { id: "far", topDoc: 8000 },
      ],
    });

    const [, farLink] = env.desktopLinks;
    if (!farLink) throw new Error("Missing far link");
    expect(env.clickLink(farLink)).toBe(true);
    expect(env.scrollCalls[0]).toEqual({ top: 7880, behavior: "auto" });
    expect(env.historyCalls[0]).toEqual({ method: "pushState", url: "#far" });

    // Short jump from 7880 -> 7200 is <= 1600 so uses smooth
    env.setScrollY(7200);
    expect(env.clickLink(farLink)).toBe(true);
    expect(env.scrollCalls[1]).toEqual({ top: 7880, behavior: "smooth" });

    const reduced = createFakeEnv({
      innerHeight: 800,
      reducedMotion: true,
      headings: [{ id: "near", topDoc: 500 }],
    });
    const reducedFirst = reduced.desktopLinks[0];
    if (!reducedFirst) throw new Error("Missing reduced first link");
    expect(reduced.clickLink(reducedFirst)).toBe(true);
    expect(reduced.scrollCalls[0]).toEqual({ top: 404, behavior: "auto" });
  });

  test("resolves percent-encoded heading IDs and closes mobile TOC before measuring", () => {
    const env = createFakeEnv({
      innerHeight: 800,
      mobileOpen: true,
      headings: [{ id: "中文标题", href: "#%E4%B8%AD%E6%96%87%E6%A0%87%E9%A2%98", topDoc: 4000 }],
    });

    expect(env.getMobileOpen()).toBe(true);
    const mobileFirst = env.mobileLinks[0];
    if (!mobileFirst) throw new Error("Missing mobile link");
    expect(env.clickLink(mobileFirst)).toBe(true);
    expect(env.getMobileOpen()).toBe(false);
    // Measured AFTER closing mobile <details>, so no +400 mobileShift in scroll target
    expect(env.scrollCalls[0]).toEqual({ top: 3904, behavior: "auto" });
  });

  test("settle watcher re-aligns on prose resize and image load above target, and cancels on user intent", () => {
    const env = createFakeEnv({
      innerHeight: 800,
      headings: [{ id: "target", topDoc: 6000 }],
    });

    const firstLink = env.desktopLinks[0];
    if (!firstLink) throw new Error("Missing desktop link");
    env.clickLink(firstLink);
    expect(env.scrollCalls).toEqual([{ top: 5904, behavior: "auto" }]);

    // Async Mermaid/KaTeX expands prose above target by 650px
    env.shiftHeadingAndProse("target", 650);
    env.flushRaf();
    expect(env.scrollCalls[1]).toEqual({ top: 6554, behavior: "auto" });

    // Image load BELOW target is ignored
    env.fireImgLoad(9000);
    env.flushRaf();
    expect(env.scrollCalls).toHaveLength(2);

    // Image load ABOVE target shifts heading down by 300px and re-aligns
    env.shiftHeadingOnly("target", 300);
    env.fireImgLoad(2000);
    env.flushRaf();
    expect(env.scrollCalls).toHaveLength(3);
    expect(env.scrollCalls[2]).toEqual({ top: 6854, behavior: "auto" });
    expect(env.getScrollY()).toBe(6854);

    // User wheel intent cancels settle watcher immediately
    const countBeforeCancel = env.scrollCalls.length;
    env.emitUserIntent("wheel");
    expect(env.getRoDisconnected()).toBeGreaterThanOrEqual(1);
    env.shiftHeadingAndProse("target", 500);
    env.flushRaf();
    expect(env.scrollCalls).toHaveLength(countBeforeCancel);
  });

  test("settle watcher auto-expires after 2200ms", () => {
    const env = createFakeEnv({
      innerHeight: 800,
      headings: [{ id: "target", topDoc: 6000 }],
    });

    const firstLink = env.desktopLinks[0];
    if (!firstLink) throw new Error("Missing desktop link");
    env.clickLink(firstLink);
    expect(env.timers.some((t) => t.ms === 2200)).toBe(true);
    env.runTimers();
    expect(env.getRoDisconnected()).toBeGreaterThanOrEqual(1);
  });

  test("scroll-position spy tracks headings accurately and auto-scrolls TOC list", () => {
    const headings = Array.from({ length: 40 }, (_, i) => ({
      id: `h-${i}`,
      topDoc: 200 + i * 500,
    }));
    const env = createFakeEnv({
      innerHeight: 800,
      scrollHeight: 20200,
      listClientHeight: 200,
      listScrollHeight: 1280,
      headings,
    });

    const firstLink = env.desktopLinks[0];
    const midLink = env.desktopLinks[25];
    const lastLink = env.desktopLinks[39];
    if (!firstLink || !midLink || !lastLink) throw new Error("Missing spy links");

    // Initially first heading is active
    expect(firstLink.attrs.get("aria-current")).toBe("location");

    // Jump deep into the article
    env.setScrollY(200 + 25 * 500 - 96);
    env.emitScroll();
    expect(midLink.attrs.get("aria-current")).toBe("location");
    expect(firstLink.attrs.has("aria-current")).toBe(false);
    expect(env.tocList.scrollTop).toBeGreaterThan(0);

    // Reaching bottom activates the final heading
    env.setScrollY(20200 - 800);
    env.emitScroll();
    expect(lastLink.attrs.get("aria-current")).toBe("location");
  });

  test("moves focus to destination heading with preventScroll without overwriting existing tabindex", () => {
    const env = createFakeEnv({
      innerHeight: 800,
      headings: [
        { id: "plain", topDoc: 600 },
        { id: "preset", topDoc: 1200, tabindex: "0" },
      ],
    });

    const [firstLink, secondLink] = env.desktopLinks;
    if (!firstLink || !secondLink) throw new Error("Missing focus links");
    expect(env.clickLink(firstLink)).toBe(true);
    const plain = env.headingMap.get("plain");
    if (!plain) throw new Error("Missing plain heading");
    expect(plain.attrs.get("tabindex")).toBe("-1");
    expect(plain.focusCalls).toEqual([{ preventScroll: true }]);

    expect(env.clickLink(secondLink)).toBe(true);
    const preset = env.headingMap.get("preset");
    if (!preset) throw new Error("Missing preset heading");
    expect(preset.attrs.get("tabindex")).toBe("0");
    expect(preset.focusCalls).toEqual([{ preventScroll: true }]);
  });
});
