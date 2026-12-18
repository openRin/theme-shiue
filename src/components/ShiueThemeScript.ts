export const HEAD_THEME_SCRIPT = `(() => {
  try {
    const saved = localStorage.getItem("rin-theme-mode");
    const pref = saved === "light" || saved === "dark" || saved === "auto" ? saved : "auto";
    const dark = pref === "dark" || (pref === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    const root = document.documentElement;
    root.dataset.colorPreference = pref;
    root.dataset.colorMode = dark ? "dark" : "light";
    root.classList.toggle("dark", dark);
  } catch {}
})();`;

export const BODY_ENHANCE_SCRIPT = `(() => {
  const root = document.documentElement;
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const applyMode = (pref) => {
    const valid = pref === "light" || pref === "dark" || pref === "auto" ? pref : "auto";
    const dark = valid === "dark" || (valid === "auto" && media.matches);
    root.dataset.colorPreference = valid;
    root.dataset.colorMode = dark ? "dark" : "light";
    root.classList.toggle("dark", dark);
  };
  let saved = "auto";
  try { saved = localStorage.getItem("rin-theme-mode") || "auto"; } catch {}
  applyMode(saved);
  media.addEventListener("change", () => {
    let pref = root.dataset.colorPreference || "auto";
    try { pref = localStorage.getItem("rin-theme-mode") || "auto"; } catch {}
    if (pref === "auto") applyMode("auto");
  });
  window.addEventListener("storage", (ev) => {
    if (ev.key === "rin-theme-mode" || ev.key === null) {
      applyMode(ev.newValue || "auto");
    }
  });
  new MutationObserver(() => {
    const expected = root.classList.contains("dark") ? "dark" : "light";
    if (root.dataset.colorMode !== expected) root.dataset.colorMode = expected;
  }).observe(root, { attributes: true, attributeFilter: ["class"] });

  const header = document.querySelector(".shiue-header");
  let wasScrolled;
  const updateHeaderScroll = () => {
    if (!header) return;
    const scrolled = window.scrollY > 24;
    if (scrolled === wasScrolled) return;
    header.classList.toggle("is-scrolled", scrolled);
    wasScrolled = scrolled;
  };
  window.addEventListener("scroll", updateHeaderScroll, { passive: true });
  updateHeaderScroll();

  const navToggle = header && header.querySelector(".shiue-nav-toggle");
  const nav = header && header.querySelector(".shiue-nav");
  if (header && navToggle && nav) {
    const mobileQuery = window.matchMedia("(max-width: 600px)");
    const setMenuOpen = (open) => {
      const active = mobileQuery.matches && open;
      navToggle.setAttribute("aria-expanded", String(active));
      navToggle.setAttribute("aria-label", active ? navToggle.dataset.closeLabel || "Close menu" : navToggle.dataset.openLabel || "Open menu");
      nav.inert = mobileQuery.matches && !active;
      nav.setAttribute("aria-hidden", String(nav.inert));
    };
    navToggle.hidden = false;
    header.classList.add("is-menu-ready");
    setMenuOpen(false);
    navToggle.addEventListener("click", () => {
      header.classList.add("is-menu-animated");
      setMenuOpen(navToggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", (ev) => {
      if (ev.target instanceof Element && ev.target.closest("a")) setMenuOpen(false);
    });
    document.addEventListener("click", (ev) => {
      if (!navToggle.contains(ev.target) && !nav.contains(ev.target)) setMenuOpen(false);
    });
    document.addEventListener("keydown", (ev) => {
      if (ev.key !== "Escape" || navToggle.getAttribute("aria-expanded") !== "true") return;
      ev.preventDefault();
      setMenuOpen(false);
      navToggle.focus({ preventScroll: true });
    });
    header.addEventListener("focusout", (ev) => {
      if (navToggle.contains(ev.relatedTarget) || nav.contains(ev.relatedTarget)) return;
      const restore = mobileQuery.matches && nav.contains(ev.target) && !ev.relatedTarget && getComputedStyle(nav).visibility === "hidden" && document.hasFocus();
      setMenuOpen(false);
      if (restore) navToggle.focus({ preventScroll: true });
    });
    mobileQuery.addEventListener("change", () => {
      const restore = mobileQuery.matches && nav.contains(document.activeElement);
      header.classList.remove("is-menu-animated");
      setMenuOpen(false);
      if (restore) navToggle.focus({ preventScroll: true });
    });
    window.addEventListener("pagehide", () => {
      header.classList.remove("is-menu-animated");
      setMenuOpen(false);
    });
  }

  document.querySelectorAll("[data-shiue-masonry]").forEach((container) => {
    if (!(container instanceof HTMLElement)) return;
    const records = new Map();
    let cards = [];
    let frame = 0;
    let prevWidth = 0;
    let prevHeight = -1;
    let observer;
    let settings;
    const schedule = () => { if (!frame) frame = requestAnimationFrame(layout); };
    const layout = () => {
      frame = 0;
      const width = container.clientWidth;
      if (!width) return;
      const widthChanged = Math.abs(width - prevWidth) > 0.5;
      if (!settings || widthChanged) {
        const styles = getComputedStyle(container);
        settings = {
          gap: parseFloat(styles.gap) || 24,
          minWidth: parseFloat(styles.getPropertyValue("--shiue-card-min")) || 260,
          maxCols: parseInt(styles.getPropertyValue("--shiue-columns-max"), 10) || 4,
        };
      }
      prevWidth = width;
      const { gap, minWidth, maxCols } = settings;
      const cols = Math.max(1, Math.min(maxCols, Math.floor((width + gap) / (minWidth + gap))));
      const cardWidth = (width - gap * (cols - 1)) / cols;
      const heights = new Array(cols).fill(0);
      const measure = [];
      container.classList.add("is-masonry");
      for (const card of cards) {
        const rec = records.get(card);
        if (rec.width !== cardWidth) {
          card.style.width = cardWidth + "px";
          card.style.position = "absolute";
          rec.width = cardWidth;
          measure.push(card);
        } else if (!rec.height) {
          measure.push(card);
        }
      }
      for (const card of measure) records.get(card).height = card.getBoundingClientRect().height;
      for (const card of cards) {
        const rec = records.get(card);
        const col = heights.indexOf(Math.min(...heights));
        const x = col * (cardWidth + gap);
        const y = heights[col];
        const moved = rec.placed && (Math.abs(x - rec.x) > 0.5 || Math.abs(y - rec.y) > 0.5);
        if (rec.x !== x) card.style.left = x + "px";
        if (rec.y !== y) card.style.top = y + "px";
        if (moved && !reducedMotion() && typeof card.animate === "function") {
          card.animate(
            [{ transform: "translate(" + (rec.x - x) + "px, " + (rec.y - y) + "px)" }, { transform: "none" }],
            { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          );
        }
        rec.x = x;
        rec.y = y;
        rec.placed = true;
        heights[col] += rec.height + gap;
      }
      const totalH = Math.max(0, ...heights) - (cards.length ? gap : 0);
      if (totalH !== prevHeight) {
        container.style.height = totalH + "px";
        prevHeight = totalH;
      }
    };
    if ("ResizeObserver" in window) {
      observer = new ResizeObserver((entries) => {
        let changed = false;
        for (const entry of entries) {
          if (entry.target === container) {
            if (Math.abs(entry.contentRect.width - prevWidth) > 0.5) changed = true;
            continue;
          }
          const rec = records.get(entry.target);
          const size = entry.borderBoxSize?.[0] || entry.borderBoxSize;
          const h = size?.blockSize ?? entry.target.offsetHeight;
          if (rec && Math.abs(h - rec.height) > 0.5) {
            rec.height = h;
            changed = true;
          }
        }
        if (changed) schedule();
      });
      observer.observe(container);
    } else {
      const invalidate = () => { for (const rec of records.values()) rec.height = 0; schedule(); };
      window.addEventListener("resize", invalidate, { passive: true });
      container.addEventListener("load", invalidate, true);
      document.fonts?.ready.then(invalidate);
    }
    const observe = () => {
      cards = Array.from(container.children).filter((el) => el instanceof HTMLElement);
      for (const card of records.keys()) {
        if (!cards.includes(card)) {
          observer?.unobserve(card);
          records.delete(card);
        }
      }
      for (const card of cards) {
        if (records.has(card)) continue;
        records.set(card, { width: 0, height: 0, x: 0, y: 0, placed: false });
        observer?.observe(card);
      }
      schedule();
    };
    new MutationObserver(observe).observe(container, { childList: true });
    observe();
  });

  const desktopToc = document.querySelector(".shiue-desktop-toc");
  if (desktopToc && "IntersectionObserver" in window) {
    const links = Array.from(desktopToc.querySelectorAll("a[href^='#']"));
    const headings = links.map((a) => document.getElementById((a.getAttribute("href") || "").slice(1))).filter(Boolean);
    if (headings.length) {
      const observer = new IntersectionObserver((entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (!visible) return;
        const activeId = visible.target.id;
        for (const link of links) {
          if ((link.getAttribute("href") || "").slice(1) === activeId) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        }
      }, { rootMargin: "-96px 0px -65% 0px" });
      for (const h of headings) observer.observe(h);
    }
  }
})();`;
