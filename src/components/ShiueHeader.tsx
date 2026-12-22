import {
  Icon,
  RawHtml,
  type SsrNode,
  type ThemeNavItem,
  type ThemeSiteViewModel,
} from "@openrin/theme-sdk";
import { ChevronDown, Settings } from "lucide";
import type { ShiueLabels } from "../labels.ts";

type ShiueNavItem = ThemeNavItem & {
  readonly folded?: boolean;
  readonly children?: readonly ThemeNavItem[];
  readonly iconSvg?: string;
  readonly iconUrl?: string;
  readonly iconOnly?: boolean;
  readonly tooltip?: string;
};

interface Props {
  site: ThemeSiteViewModel;
  labels: ShiueLabels;
  homeHref: string;
  headerActions?: SsrNode;
}

function hasChildren(
  item: ShiueNavItem,
): item is ShiueNavItem & { readonly children: readonly ThemeNavItem[] } {
  return Array.isArray(item.children) && item.children.length > 0;
}

function isItemActive(item: ShiueNavItem): boolean {
  if (item.active) return true;
  return Boolean(item.children?.some((child) => child.active));
}

function renderNavIcon(item: ShiueNavItem) {
  if (!item.iconSvg && !item.iconUrl) return null;
  return (
    <span class="rin-nav-icon" aria-hidden="true">
      {item.iconSvg ? (
        <RawHtml html={item.iconSvg} />
      ) : (
        <img src={item.iconUrl} alt="" decoding="async" />
      )}
    </span>
  );
}

function isItemIconOnly(item: ShiueNavItem): boolean {
  return Boolean(item.iconOnly && (item.iconSvg || item.iconUrl));
}

function renderLeafLink(item: ShiueNavItem, menuItem: boolean) {
  const iconOnly = isItemIconOnly(item);
  const tooltip = item.tooltip?.trim() || (iconOnly ? item.label : undefined);
  const cls = menuItem
    ? iconOnly
      ? "shiue-nav-menu-item is-icon-only"
      : "shiue-nav-menu-item"
    : iconOnly
      ? "shiue-nav-link--icon-only"
      : undefined;

  return (
    <a
      href={item.href}
      class={cls}
      data-rin-nav-item={menuItem ? undefined : ""}
      aria-current={item.active ? "page" : undefined}
      aria-label={iconOnly ? item.label : undefined}
      title={tooltip}
      data-rin-tooltip={menuItem ? undefined : tooltip}
      data-rin-menu-tooltip={menuItem ? tooltip : undefined}
      target={item.external ? "_blank" : undefined}
      rel={item.external ? "noopener noreferrer" : undefined}
    >
      {renderNavIcon(item)}
      {iconOnly ? <span class="rin-nav-label-sr">{item.label}</span> : item.label}
    </a>
  );
}

function renderGroupDropdown(
  item: ShiueNavItem & { readonly children: readonly ThemeNavItem[] },
  index: number,
) {
  const iconOnly = isItemIconOnly(item);
  const tooltip = item.tooltip?.trim() || (iconOnly ? item.label : undefined);
  const allChildrenIconOnly = item.children.length > 0 && item.children.every(isItemIconOnly);
  const active = isItemActive(item);
  const menuId = `shiue-nav-menu-${index}`;

  return (
    <div
      class={active ? "shiue-nav-dropdown is-active" : "shiue-nav-dropdown"}
      data-rin-nav-item=""
      data-rin-nav-group=""
    >
      <button
        type="button"
        class={active ? "shiue-nav-trigger is-active" : "shiue-nav-trigger"}
        aria-expanded="false"
        aria-controls={menuId}
        aria-current={item.active ? "page" : active ? "true" : undefined}
        aria-label={iconOnly ? item.label : undefined}
        title={tooltip}
        data-rin-tooltip={tooltip}
      >
        {renderNavIcon(item)}
        {iconOnly ? (
          <span class="rin-nav-label-sr">{item.label}</span>
        ) : (
          <span class="shiue-nav-trigger-label">{item.label}</span>
        )}
        <span class="shiue-nav-chevron" aria-hidden="true">
          <Icon icon={ChevronDown} size={13} />
        </span>
      </button>
      <div
        id={menuId}
        class={allChildrenIconOnly ? "shiue-nav-menu is-icon-only-menu" : "shiue-nav-menu"}
        hidden
      >
        {item.children.map((child) => renderLeafLink(child, true))}
      </div>
    </div>
  );
}

function renderFoldedItem(item: ShiueNavItem) {
  if (!hasChildren(item)) return renderLeafLink(item, true);
  return (
    <div class="shiue-nav-menu-group" data-rin-nav-folded-group="">
      <div class="shiue-nav-menu-heading">{item.label}</div>
      {item.children.map((child) => renderLeafLink(child, true))}
    </div>
  );
}

export function ShiueHeader({ site, labels, homeHref, headerActions }: Props) {
  const navItems: readonly ShiueNavItem[] = site.navItems;
  const pinnedItems = navItems.filter((item) => !item.folded);
  const foldedItems = navItems.filter((item) => Boolean(item.folded));
  const hasFolded = foldedItems.length > 0;
  const hasFoldedActive = foldedItems.some(isItemActive);
  const siteDescription = site.siteDescription?.trim() ?? "";
  const showSiteDescription =
    site.themeSettings.showSiteDescription !== false && siteDescription.length > 0;
  const showAdminEntry = site.embeddedAdminEnabled && site.themeSettings.showAdminEntry !== false;

  return (
    <header class="shiue-header">
      <div class="shiue-brand">
        <a class="shiue-site-name" href={homeHref}>
          {site.siteName}
        </a>
        {showSiteDescription ? <span class="shiue-site-desc">{siteDescription}</span> : null}
      </div>

      <div class="shiue-header-right">
        <button
          class="shiue-nav-toggle"
          type="button"
          aria-label={labels.menuOpen}
          aria-expanded="false"
          aria-controls="shiue-site-nav"
          data-open-label={labels.menuOpen}
          data-close-label={labels.menuClose}
          hidden
        >
          <span class="shiue-nav-icon" aria-hidden="true" />
        </button>

        <nav id="shiue-site-nav" class="shiue-nav" aria-label="Main navigation">
          {pinnedItems.map((item, index) =>
            hasChildren(item) ? renderGroupDropdown(item, index) : renderLeafLink(item, false),
          )}

          <div
            class={
              hasFoldedActive
                ? "shiue-nav-dropdown shiue-nav-more is-active"
                : "shiue-nav-dropdown shiue-nav-more"
            }
            data-rin-nav-more=""
            hidden={!hasFolded ? true : undefined}
          >
            <button
              type="button"
              class={
                hasFoldedActive
                  ? "shiue-nav-trigger shiue-nav-more-btn is-active"
                  : "shiue-nav-trigger shiue-nav-more-btn"
              }
              aria-expanded="false"
              aria-controls="shiue-nav-more-menu"
            >
              <span class="shiue-nav-trigger-label">{labels.navMore}</span>
              <span class="shiue-nav-chevron" aria-hidden="true">
                <Icon icon={ChevronDown} size={13} />
              </span>
            </button>
            <div id="shiue-nav-more-menu" class="shiue-nav-menu" hidden>
              <div class="shiue-nav-auto-slot" data-rin-nav-auto-slot="" hidden />
              {hasFolded ? (
                <div class="shiue-nav-folded-slot" data-rin-nav-folded-slot="">
                  {foldedItems.map((item) => renderFoldedItem(item))}
                </div>
              ) : null}
            </div>
          </div>

          {headerActions || showAdminEntry ? (
            <div class="shiue-nav-actions">
              {headerActions}
              {showAdminEntry ? (
                <a
                  href="/admin/"
                  class="shiue-header-icon-btn shiue-admin-entry"
                  aria-label={labels.adminDashboard}
                  title={labels.adminDashboard}
                >
                  <Icon icon={Settings} size={16} />
                  <span class="sr-only">{labels.adminDashboard}</span>
                </a>
              ) : null}
            </div>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
