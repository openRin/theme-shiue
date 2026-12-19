/**
 * Raw inline JS snippet (appended inside `BODY_ENHANCE_SCRIPT` and compacted by
 * `compactInlineJs`) that handles resilient TOC jumps, mobile TOC closing,
 * post-jump async layout settle watching, and scroll-position TOC scroll-spy.
 *
 * Keep this snippet strictly ES2020-compatible with no template literals,
 * no block comments, and no regex literals containing quotes or `//`.
 */
export const TOC_ENHANCE_SOURCE = `
  // TOC click jumps, async layout settle watcher & scroll-position spy
  const tocOff = () => {
    const v = parseFloat(getComputedStyle(r).getPropertyValue("--header-scroll-offset"));
    return Number.isFinite(v) && v >= 0 ? v : 96;
  };
  const findHeading = (raw) => {
    if (!raw) return null;
    let el = d.getElementById(raw);
    if (el) return el;
    try {
      const dec = decodeURIComponent(raw);
      if (dec !== raw) el = d.getElementById(dec);
    } catch {}
    return el;
  };
  const revealTocLink = (toc, a) => {
    const list = toc && toc.querySelector(".shiue-toc-list");
    if (!list || !a || list.scrollHeight <= list.clientHeight) return;
    const lr = list.getBoundingClientRect(),
      ar = a.getBoundingClientRect(),
      pad = 24;
    if (ar.top < lr.top + pad) list.scrollTop += ar.top - lr.top - pad;
    else if (ar.bottom > lr.bottom - pad) list.scrollTop += ar.bottom - lr.bottom + pad;
  };

  let tocSetActive = null,
    tocStopSettle = null,
    tocCleanupSpy = null;

  const stopSettle = () => {
    if (tocStopSettle) {
      const fn = tocStopSettle;
      tocStopSettle = null;
      fn();
    }
  };

  const watchSettle = (target, off) => {
    stopSettle();
    const prose = (typeof target.closest === "function" && target.closest(".rin-prose")) || d.querySelector(".rin-prose");
    let active = true,
      raf = 0,
      ro = null,
      lastH = prose ? prose.getBoundingClientRect().height : 0;
    const align = () => {
      if (!active || raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!active) return;
        const diff = target.getBoundingClientRect().top - off;
        if (abs(diff) <= 2) return;
        const sh = d.documentElement ? d.documentElement.scrollHeight : 0;
        const maxS = sh > 0 ? Math.max(0, sh - w.innerHeight) : Infinity;
        const next = Math.min(maxS, Math.max(0, w.scrollY + diff));
        if (abs(next - w.scrollY) > 2) w.scrollTo({ top: next, behavior: "auto" });
      });
    };
    const onImgLoad = (e) => {
      const t = e && e.target;
      if (!active || !t || t.tagName !== "IMG") return;
      if (t.getBoundingClientRect().top <= target.getBoundingClientRect().top) align();
    };
    const intentEvents = ["wheel", "touchstart", "pointerdown", "keydown"];
    const cancelOpts = { passive: true, capture: true };
    const timer = setTimeout(stopSettle, 2200);
    const cleanup = () => {
      active = false;
      clearTimeout(timer);
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      if (ro) ro.disconnect();
      d.removeEventListener("load", onImgLoad, true);
      for (const ev of intentEvents) w.removeEventListener(ev, stopSettle, cancelOpts);
    };
    tocStopSettle = cleanup;
    if (prose && "ResizeObserver" in w) {
      ro = new ResizeObserver(() => {
        if (!active) return;
        const h = prose.getBoundingClientRect().height;
        if (abs(h - lastH) > 1) {
          lastH = h;
          align();
        }
      });
      ro.observe(prose);
    }
    on(d, "load", onImgLoad, true);
    for (const ev of intentEvents) on(w, ev, stopSettle, cancelOpts);
  };

  on(d, "click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const t = e.target;
    const link = t && typeof t.closest === "function"
      ? t.closest(".shiue-desktop-toc a[href^='#'], .shiue-mobile-toc a[href^='#']")
      : null;
    if (!link) return;
    const raw = (link.getAttribute("href") || "").slice(1);
    const target = findHeading(raw);
    if (!target) return;
    e.preventDefault();
    const det = link.closest("details.shiue-mobile-toc");
    if (det && det.open) det.open = false;
    const href = "#" + raw;
    if (w.location.hash !== href) {
      try {
        w.history.pushState(null, "", href);
      } catch {
        try {
          w.history.replaceState(null, "", href);
        } catch {}
      }
    }
    const off = tocOff();
    const top = Math.max(0, target.getBoundingClientRect().top + w.scrollY - off);
    const delta = top - w.scrollY;
    const behavior = abs(delta) > 2 * w.innerHeight || rm() ? "auto" : "smooth";
    w.scrollTo({ top, behavior });
    if (typeof target.hasAttribute === "function" && !target.hasAttribute("tabindex")) {
      target.setAttribute("tabindex", "-1");
    }
    if (typeof target.focus === "function") target.focus({ preventScroll: true });
    if (tocSetActive) tocSetActive(target);
    watchSettle(target, off);
  });

  const bindTocSpy = (toc) => {
    if (tocCleanupSpy) {
      tocCleanupSpy();
      tocCleanupSpy = null;
      tocSetActive = null;
    }
    if (!toc) return;
    const ls = Array.from(toc.querySelectorAll("a[href^='#']"));
    const entries = [];
    for (const a of ls) {
      const el = findHeading((a.getAttribute("href") || "").slice(1));
      if (el) entries.push({ a, el });
    }
    if (!entries.length) return;
    let activeEl = null,
      raf = 0;
    const setActive = (el) => {
      if (!el || el === activeEl) return;
      activeEl = el;
      let hit = null;
      for (const x of entries) {
        if (x.el === el) {
          x.a.setAttribute("aria-current", "location");
          hit = x.a;
        } else {
          x.a.removeAttribute("aria-current");
        }
      }
      if (hit) revealTocLink(toc, hit);
    };
    const update = () => {
      raf = 0;
      const off = tocOff() + 24;
      const sh = d.documentElement ? d.documentElement.scrollHeight : 0;
      if (sh > 0 && w.scrollY + w.innerHeight >= sh - 4) {
        setActive(entries[entries.length - 1].el);
        return;
      }
      let cur = entries[0].el;
      for (const x of entries) {
        if (x.el.getBoundingClientRect().top <= off) cur = x.el;
        else break;
      }
      setActive(cur);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    tocSetActive = setActive;
    on(w, "scroll", schedule, { passive: true });
    on(w, "resize", schedule, { passive: true });
    tocCleanupSpy = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      w.removeEventListener("scroll", schedule);
      w.removeEventListener("resize", schedule);
    };
    update();
  };
  bindTocSpy(d.querySelector(".shiue-desktop-toc:not([hidden])"));

  on(d, "rin:prose-unlocked", (e) => {
    const dt = e?.detail;
    if (dt?.container instanceof HTMLElement) dt.container.classList.add("shiue-prose");
    const items = Array.isArray(dt?.toc) ? dt.toc : [];
    if (items.length <= 1) return;
    const min = items.reduce((m, i) => Math.min(m, i.depth), Infinity);
    const fill = (ul, step) => {
      const f = d.createDocumentFragment();
      for (const i of items) {
        const li = d.createElement("li"), a = d.createElement("a");
        li.style.paddingLeft = Math.min(Math.max(0, i.depth - min), 3) * step + "px";
        a.href = "#" + i.id;
        a.textContent = i.text;
        li.appendChild(a);
        f.appendChild(li);
      }
      ul.replaceChildren(f);
    };
    const mob = d.querySelector("[data-shiue-mobile-toc]");
    const mobUl = mob?.querySelector(".shiue-toc-list");
    if (mob && mobUl) { fill(mobUl, 14); mob.hidden = false; }
    const desk = d.querySelector("[data-shiue-desktop-toc]");
    const deskUl = desk?.querySelector(".shiue-toc-list");
    if (desk && deskUl) { fill(deskUl, 12); desk.hidden = false; bindTocSpy(desk); }
  });
`;
