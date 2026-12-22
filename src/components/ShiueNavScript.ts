/**
 * Raw inline JS snippet (appended inside `HEADER_ENHANCE_SCRIPT` and compacted by
 * `compactInlineJs`) that manages multi-level nav dropdowns, Priority+ desktop
 * auto-overflow into the "More" menu, and mobile drawer flattening sync.
 *
 * Keep this snippet strictly ES2020-compatible with no template literals,
 * no block comments, and no regex literals containing quotes or `//`.
 * Uses safe DOM methods (`cloneNode`, `createElement`, `replaceChildren`) only.
 */
export const NAV_OVERFLOW_SOURCE = `
  const drops = Array.from(nav.querySelectorAll(".shiue-nav-dropdown")),
    more = nav.querySelector("[data-rin-nav-more]"),
    moreBtn = more && more.querySelector(".shiue-nav-trigger"),
    autoSlot = more && more.querySelector("[data-rin-nav-auto-slot]"),
    foldedSlot = more && more.querySelector("[data-rin-nav-folded-slot]"),
    actions = nav.querySelector(".shiue-nav-actions"),
    brand = hdr.querySelector(".shiue-brand"),
    items = Array.from(nav.querySelectorAll(":scope > [data-rin-nav-item]")),
    hasFolded = Boolean(foldedSlot && foldedSlot.children.length > 0),
    foldedActive = Boolean(foldedSlot && foldedSlot.querySelector('[aria-current="page"]'));

  const noHover = () => Boolean(w.matchMedia && w.matchMedia("(hover: none), (pointer: coarse)").matches);
  let tipEl = null,
    activeTip = null;
  const hideTip = () => {
    activeTip = null;
    if (tipEl) tipEl.hidden = true;
  };
  const showTip = (link) => {
    const txt = link && link.getAttribute ? link.getAttribute("data-rin-menu-tooltip") : "";
    if (!txt || !d.body || mob.matches || noHover()) {
      hideTip();
      return;
    }
    if (link.hasAttribute("title")) link.removeAttribute("title");
    if (!tipEl) {
      tipEl = d.createElement("div");
      tipEl.className = "shiue-nav-tooltip";
      tipEl.setAttribute("role", "tooltip");
      tipEl.hidden = true;
      d.body.appendChild(tipEl);
    }
    activeTip = link;
    tipEl.textContent = txt;
    tipEl.style.left = "0px";
    tipEl.style.top = "0px";
    tipEl.hidden = false;
    const r = link.getBoundingClientRect(),
      tr = tipEl.getBoundingClientRect(),
      menu = link.closest ? link.closest(".shiue-nav-menu") : null,
      mr = menu ? menu.getBoundingClientRect() : null,
      vw = w.innerWidth || (d.documentElement && d.documentElement.clientWidth) || 0,
      vh = w.innerHeight || (d.documentElement && d.documentElement.clientHeight) || 0;
    let left = r.left + (r.width - tr.width) / 2;
    if (vw) left = Math.max(8, Math.min(left, vw - tr.width - 8));
    const preferAbove = Boolean(mr && mr.bottom - r.bottom >= 20);
    let top = preferAbove ? r.top - tr.height - 6 : r.bottom + 6;
    if (preferAbove && top < 8) top = r.bottom + 6;
    else if (!preferAbove && vh && top + tr.height > vh - 8) top = Math.max(8, r.top - tr.height - 6);
    tipEl.style.left = Math.round(left) + "px";
    tipEl.style.top = Math.round(top) + "px";
  };

  const setDropOpen = (dd, open) => {
    const t = dd.querySelector(".shiue-nav-trigger"),
      m = dd.querySelector(".shiue-nav-menu");
    if (t) t.setAttribute(AE, String(open));
    if (m) m.hidden = !open;
  };
  const closeDrops = (except) => {
    hideTip();
    for (let i = 0; i < drops.length; i++) {
      if (drops[i] !== except) setDropOpen(drops[i], false);
    }
  };
  on(d, "mouseover", (e) => {
    const el = e.target,
      link = el && el.closest ? el.closest(".shiue-nav-menu a[data-rin-menu-tooltip]") : null;
    if (link) showTip(link);
  });
  on(d, "mouseout", (e) => {
    if (!activeTip) return;
    const next = e.relatedTarget;
    if (!next || !activeTip.contains(next)) hideTip();
  });
  on(d, "focusin", (e) => {
    const el = e.target,
      link = el && el.closest ? el.closest(".shiue-nav-menu a[data-rin-menu-tooltip]") : null;
    if (link) {
      let vis = true;
      try { vis = link.matches(":focus-visible"); } catch { vis = true; }
      if (vis) showTip(link);
    }
  });
  on(d, "focusout", (e) => {
    if (activeTip && (e.target === activeTip || (activeTip.contains && activeTip.contains(e.target)))) {
      hideTip();
    }
  });
  on(d, "scroll", hideTip, true);
  const syncTab = () => {
    for (let i = 0; i < drops.length; i++) {
      const t = drops[i].querySelector(".shiue-nav-trigger");
      if (!t) continue;
      if (mob.matches) t.setAttribute("tabindex", "-1");
      else t.removeAttribute("tabindex");
    }
  };
  const isActiveItem = (el) => {
    if (el.getAttribute("aria-current") === "page") return true;
    if (el.classList.contains("is-active")) return true;
    return Boolean(el.querySelector('[aria-current="page"]'));
  };
  const cloneMenuLink = (src) => {
    const c = src.cloneNode(true);
    c.removeAttribute("data-rin-nav-item");
    c.removeAttribute("data-rin-tooltip");
    c.removeAttribute("data-rin-menu-tooltip");
    c.removeAttribute("hidden");
    c.className = "shiue-nav-menu-item";
    const sr = c.querySelector(".rin-nav-label-sr");
    if (sr) sr.className = "";
    return c;
  };
  const cloneMenuGroup = (src) => {
    const wrap = d.createElement("div");
    wrap.className = "shiue-nav-menu-group";
    const lbl = src.querySelector(".shiue-nav-trigger-label") || src.querySelector(".rin-nav-label-sr");
    const hd = d.createElement("div");
    hd.className = "shiue-nav-menu-heading";
    hd.textContent = lbl ? lbl.textContent || "" : "";
    wrap.appendChild(hd);
    const links = src.querySelectorAll(".shiue-nav-menu a");
    for (let j = 0; j < links.length; j++) {
      const c = links[j].cloneNode(true);
      wrap.appendChild(c);
    }
    return wrap;
  };

  let widths = [],
    moreW = 76,
    brandW = 0,
    lastHdrW = -1,
    lastSig = "";

  const measure = () => {
    if (mob.matches || !items.length || !more) return;
    const prevItems = items.map((el) => el.hidden),
      prevMore = more.hidden;
    for (let i = 0; i < items.length; i++) items[i].hidden = false;
    more.hidden = false;
    widths = items.map((el) => Math.ceil(el.getBoundingClientRect().width));
    const mw = Math.ceil(more.getBoundingClientRect().width);
    if (mw > 0) moreW = mw;
    if (brand) {
      let bw = 0;
      const kids = brand.children;
      for (let i = 0; i < kids.length; i++) {
        const kw = Math.ceil(kids[i].scrollWidth);
        bw = Math.max(bw, kids[i].tagName === "A" ? kw : Math.min(kw, 240));
      }
      brandW = bw;
    }
    for (let i = 0; i < items.length; i++) items[i].hidden = prevItems[i];
    more.hidden = prevMore;
  };

  const resetMobile = () => {
    for (let i = 0; i < items.length; i++) items[i].hidden = false;
    if (autoSlot) {
      autoSlot.replaceChildren();
      autoSlot.hidden = true;
    }
    if (more) {
      more.hidden = !hasFolded;
      more.classList.toggle("is-active", foldedActive);
    }
    if (moreBtn) moreBtn.classList.toggle("is-active", foldedActive);
    lastSig = "m";
  };

  const layout = () => {
    if (!more || !autoSlot) return;
    if (mob.matches) {
      if (lastSig !== "m") resetMobile();
      return;
    }
    const hw = hdr.clientWidth;
    if (!hw) return;
    lastHdrW = hw;
    if (!widths.length) measure();
    const hs = getComputedStyle(hdr),
      padX = (parseFloat(hs.paddingLeft) || 0) + (parseFloat(hs.paddingRight) || 0),
      hdrGap = parseFloat(hs.gap || hs.columnGap) || 32,
      ns = getComputedStyle(nav),
      gap = parseFloat(ns.gap || ns.columnGap) || 6,
      actW = actions
        ? Math.ceil(actions.getBoundingClientRect().width) + (parseFloat(getComputedStyle(actions).marginLeft) || 0)
        : 0,
      budget = hw - padX - (brand ? brandW + hdrGap : 0) - actW - (actW > 0 ? gap : 0);

    let total = 0;
    for (let i = 0; i < widths.length; i++) total += widths[i] + (i > 0 ? gap : 0);
    if (hasFolded) total += gap + moreW;

    const overflow = [];
    if (total <= budget + 0.5) {
      for (let i = 0; i < items.length; i++) items[i].hidden = false;
    } else {
      let used = 0,
        spilled = false;
      for (let i = 0; i < items.length; i++) {
        const next = used + (used > 0 ? gap : 0) + widths[i];
        if (!spilled && next + gap + moreW <= budget + 0.5) {
          used = next;
          items[i].hidden = false;
        } else {
          spilled = true;
          items[i].hidden = true;
          if (items[i].hasAttribute("data-rin-nav-group")) setDropOpen(items[i], false);
          overflow.push(items[i]);
        }
      }
    }

    const sig = "d:" + overflow.length;
    if (sig !== lastSig) {
      lastSig = sig;
      const nodes = [];
      for (let i = 0; i < overflow.length; i++) {
        const el = overflow[i];
        nodes.push(el.hasAttribute("data-rin-nav-group") ? cloneMenuGroup(el) : cloneMenuLink(el));
      }
      autoSlot.replaceChildren(...nodes);
      autoSlot.hidden = overflow.length === 0;
    }

    const showMore = overflow.length > 0 || hasFolded;
    more.hidden = !showMore;
    if (!showMore) setDropOpen(more, false);
    const anyActive = foldedActive || overflow.some(isActiveItem);
    more.classList.toggle("is-active", anyActive);
    if (moreBtn) moreBtn.classList.toggle("is-active", anyActive);
  };

  let layRaf = 0;
  const scheduleLayout = () => {
    if (layRaf) return;
    layRaf = requestAnimationFrame(() => {
      layRaf = 0;
      const cw = hdr.clientWidth;
      if (!cw) return;
      if (mob.matches) {
        if (lastSig !== "m") resetMobile();
        return;
      }
      if (lastSig !== "m" && Math.abs(cw - lastHdrW) <= 0.5) return;
      layout();
    });
  };
  syncTab();
  measure();
  layout();
  if ("ResizeObserver" in w) {
    new ResizeObserver(() => {
      scheduleLayout();
    }).observe(hdr);
  } else {
    on(w, "resize", scheduleLayout, { passive: true });
  }
  if (d.fonts && d.fonts.ready) {
    d.fonts.ready.then(() => {
      if (!mob.matches) {
        measure();
        lastSig = "";
        layout();
      }
    });
  }
`;
