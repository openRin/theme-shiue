/**
 * Strip single-line comments, unnecessary whitespace, and redundant semicolons
 * before closing braces from static inline JS once at module load so SSR HTML
 * emits compact `<script>` tags while keeping the source readable.
 */
function compactInlineJs(source: string): string {
  let out = "";
  let i = 0;
  let pendingSpace = false;
  const isWord = (c: string) => /[A-Za-z0-9_$]/.test(c);

  while (i < source.length) {
    const ch = source[i]!;
    if (ch === '"' || ch === "'") {
      pendingSpace = false;
      const quote = ch;
      out += source[i++]!;
      while (i < source.length) {
        const c = source[i++]!;
        out += c;
        if (c === "\\" && i < source.length) out += source[i++]!;
        else if (c === quote) break;
      }
      continue;
    }
    if (ch === "/" && source[i + 1] === "/") {
      i += 2;
      while (i < source.length && source[i] !== "\n") i++;
      pendingSpace = true;
      continue;
    }
    if (ch <= " ") {
      pendingSpace = true;
      i++;
      continue;
    }
    if (ch === "}" && out[out.length - 1] === ";") {
      out = out.slice(0, -1);
    }
    if (pendingSpace) {
      const prev = out[out.length - 1] ?? "";
      if ((isWord(prev) && isWord(ch)) || (prev === ch && (ch === "+" || ch === "-"))) {
        out += " ";
      }
      pendingSpace = false;
    }
    out += ch;
    i++;
  }
  return out;
}

export const HEAD_THEME_SCRIPT = compactInlineJs(`(() => {
  const r = document.documentElement;
  r.classList.add("shiue-js");
  try {
    const s = localStorage.getItem("rin-theme-mode"),
      p = s === "light" || s === "dark" || s === "auto" ? s : "auto",
      d = p === "dark" || (p === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    r.dataset.colorPreference = p;
    r.dataset.colorMode = d ? "dark" : "light";
    r.classList.toggle("dark", d);
  } catch {}
})();`);

export const HEADER_ENHANCE_SCRIPT = compactInlineJs(`(() => {
  const d = document, w = window,
    on = (t, e, f, o) => t.addEventListener(e, f, o),
    mq = (q) => w.matchMedia(q),
    hdr = d.querySelector(".shiue-header");
  if (!hdr) return;
  let sc;
  const upd = () => {
    const v = w.scrollY > 24;
    if (v !== sc) { hdr.classList.toggle("is-scrolled", v); sc = v; }
  };
  on(w, "scroll", upd, { passive: true });
  upd();

  const btn = hdr.querySelector(".shiue-nav-toggle"), nav = hdr.querySelector(".shiue-nav");
  if (!btn || !nav) return;
  const mob = mq("(max-width: 600px)"), AE = "aria-expanded", MA = "is-menu-animated",
    cl = hdr.classList,
    focusBtn = () => btn.focus({ preventScroll: true }),
    setOpen = (o) => {
      const a = mob.matches && o;
      btn.setAttribute(AE, String(a));
      btn.setAttribute("aria-label", a ? btn.dataset.closeLabel || "Close menu" : btn.dataset.openLabel || "Open menu");
      nav.inert = mob.matches && !a;
      nav.setAttribute("aria-hidden", String(nav.inert));
    };
  btn.hidden = false;
  cl.add("is-menu-ready");
  setOpen(false);
  on(btn, "click", () => { cl.add(MA); setOpen(btn.getAttribute(AE) !== "true"); });
  on(nav, "click", (e) => { if (e.target instanceof Element && e.target.closest("a")) setOpen(false); });
  on(d, "click", (e) => { if (!btn.contains(e.target) && !nav.contains(e.target)) setOpen(false); });
  on(d, "keydown", (e) => {
    if (e.key !== "Escape" || btn.getAttribute(AE) !== "true") return;
    e.preventDefault();
    setOpen(false);
    focusBtn();
  });
  on(hdr, "focusout", (e) => {
    if (btn.contains(e.relatedTarget) || nav.contains(e.relatedTarget)) return;
    const rs = mob.matches && nav.contains(e.target) && !e.relatedTarget && getComputedStyle(nav).visibility === "hidden" && d.hasFocus();
    setOpen(false);
    if (rs) focusBtn();
  });
  on(mob, "change", () => {
    const rs = mob.matches && nav.contains(d.activeElement);
    cl.remove(MA);
    setOpen(false);
    if (rs) focusBtn();
  });
  on(w, "pagehide", () => { cl.remove(MA); setOpen(false); });
  on(w, "pageshow", (e) => { if (e.persisted) { cl.remove(MA); setOpen(false); } });
})();`);

export const BODY_ENHANCE_SCRIPT = compactInlineJs(`(() => {
  const d = document, w = window, r = d.documentElement,
    on = (t, e, f, o) => t.addEventListener(e, f, o),
    mq = (q) => w.matchMedia(q);

  // Theme mode synchronization
  const K = "rin-theme-mode", A = "auto", D = "dark", L = "light",
    m = mq("(prefers-color-scheme: dark)"),
    rm = () => mq("(prefers-reduced-motion: reduce)").matches,
    readPref = (fb) => { try { return localStorage.getItem(K) || A; } catch { return fb; } },
    apply = (p) => {
      const v = p === L || p === D || p === A ? p : A,
        dk = v === D || (v === A && m.matches);
      r.dataset.colorPreference = v;
      r.dataset.colorMode = dk ? D : L;
      r.classList.toggle(D, dk);
    };
  apply(readPref(A));
  on(m, "change", () => { if (readPref(r.dataset.colorPreference || A) === A) apply(A); });
  on(w, "storage", (e) => { if (e.key === K || e.key === null) apply(e.newValue || A); });
  new MutationObserver(() => {
    const ex = r.classList.contains(D) ? D : L;
    if (r.dataset.colorMode !== ex) r.dataset.colorMode = ex;
  }).observe(r, { attributes: true, attributeFilter: ["class"] });

  // Masonry layout
  const abs = Math.abs;
  d.querySelectorAll("[data-shiue-masonry]").forEach((box) => {
    if (!(box instanceof HTMLElement)) return;
    const map = new Map();
    let els = [], raf = 0, pw = 0, ph = -1, ro, cfg;
    const run = () => { if (!raf) raf = requestAnimationFrame(lay); },
      lay = () => {
        raf = 0;
        const bw = box.clientWidth;
        if (!bw) return;
        if (!cfg || abs(bw - pw) > 0.5) {
          const cs = getComputedStyle(box);
          cfg = [
            parseFloat(cs.gap) || 24,
            parseFloat(cs.getPropertyValue("--shiue-card-min")) || 260,
            parseInt(cs.getPropertyValue("--shiue-columns-max"), 10) || 4
          ];
        }
        pw = bw;
        const [gap, minW, maxC] = cfg,
          cols = Math.max(1, Math.min(maxC, Math.floor((bw + gap) / (minW + gap)))),
          cw = (bw - gap * (cols - 1)) / cols,
          hs = new Array(cols).fill(0),
          ms = [];
        box.classList.add("is-masonry");
        for (const el of els) {
          const rc = map.get(el);
          if (rc.w !== cw) {
            el.style.width = cw + "px";
            el.style.position = "absolute";
            rc.w = cw;
            ms.push(el);
          } else if (!rc.h) {
            ms.push(el);
          }
        }
        for (const el of ms) map.get(el).h = el.getBoundingClientRect().height;
        for (const el of els) {
          const rc = map.get(el),
            c = hs.indexOf(Math.min(...hs)),
            x = c * (cw + gap),
            y = hs[c],
            mv = rc.p && (abs(x - rc.x) > 0.5 || abs(y - rc.y) > 0.5);
          if (rc.x !== x) el.style.left = x + "px";
          if (rc.y !== y) el.style.top = y + "px";
          if (mv && !rm() && typeof el.animate === "function") {
            el.animate(
              [{ transform: "translate(" + (rc.x - x) + "px, " + (rc.y - y) + "px)" }, { transform: "none" }],
              { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
            );
          }
          rc.x = x;
          rc.y = y;
          rc.p = true;
          hs[c] += rc.h + gap;
        }
        const th = Math.max(0, ...hs) - (els.length ? gap : 0);
        if (th !== ph) {
          box.style.height = th + "px";
          ph = th;
        }
      };
    if ("ResizeObserver" in w) {
      ro = new ResizeObserver((es) => {
        let ch = false;
        for (const e of es) {
          if (e.target === box) {
            if (abs(e.contentRect.width - pw) > 0.5) ch = true;
            continue;
          }
          const rc = map.get(e.target),
            sz = e.borderBoxSize?.[0] || e.borderBoxSize,
            h = sz?.blockSize ?? e.target.offsetHeight;
          if (rc && abs(h - rc.h) > 0.5) {
            rc.h = h;
            ch = true;
          }
        }
        if (ch) run();
      });
      ro.observe(box);
    } else {
      const inv = () => { for (const rc of map.values()) rc.h = 0; run(); };
      on(w, "resize", inv, { passive: true });
      on(box, "load", inv, true);
      d.fonts?.ready.then(inv);
    }
    const obs = () => {
      els = Array.from(box.children).filter((el) => el instanceof HTMLElement);
      for (const el of map.keys()) {
        if (!els.includes(el)) {
          ro?.unobserve(el);
          map.delete(el);
        }
      }
      for (const el of els) {
        if (map.has(el)) continue;
        map.set(el, { w: 0, h: 0, x: 0, y: 0, p: false });
        ro?.observe(el);
      }
      run();
    };
    new MutationObserver(obs).observe(box, { childList: true });
    obs();
  });

  // Desktop TOC scroll-spy & unlocked prose hydration
  const bindTocSpy = (toc) => {
    if (!toc || !("IntersectionObserver" in w)) return;
    const ls = Array.from(toc.querySelectorAll("a[href^='#']")),
      hs = ls.map((a) => d.getElementById((a.getAttribute("href") || "").slice(1))).filter(Boolean);
    if (!hs.length) return;
    const io = new IntersectionObserver((es) => {
      const v = es.find((e) => e.isIntersecting);
      if (!v) return;
      const id = v.target.id;
      for (const a of ls) {
        if ((a.getAttribute("href") || "").slice(1) === id) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      }
    }, { rootMargin: "-96px 0px -65% 0px" });
    for (const h of hs) io.observe(h);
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
})();`);
