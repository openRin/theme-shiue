import { Icon, RawHtml, type SsrNode, type ThemeNavItem, type ThemeSiteViewModel } from "@openrin/theme-sdk";
import { Settings } from "lucide";
import type { ShiueLabels } from "../labels.ts";

type ShiueNavItem = ThemeNavItem & {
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

export function ShiueHeader({ site, labels, homeHref, headerActions }: Props) {
  const navItems: readonly ShiueNavItem[] = site.navItems;
  const siteDescription = site.siteDescription?.trim() ?? "";
  const showSiteDescription =
    site.themeSettings.showSiteDescription !== false && siteDescription.length > 0;
  const showAdminEntry =
    site.embeddedAdminEnabled && site.themeSettings.showAdminEntry !== false;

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
          {navItems.map((item) => {
            const hasIcon = Boolean(item.iconSvg || item.iconUrl);
            const iconOnly = Boolean(item.iconOnly && hasIcon);
            const tooltip = item.tooltip?.trim() || (iconOnly ? item.label : undefined);
            return (
              <a
                href={item.href}
                class={iconOnly ? "shiue-nav-link--icon-only" : undefined}
                aria-current={item.active ? "page" : undefined}
                aria-label={iconOnly ? item.label : undefined}
                title={tooltip}
                data-rin-tooltip={tooltip}
                target={item.external ? "_blank" : undefined}
                rel={item.external ? "noopener noreferrer" : undefined}
              >
                {hasIcon ? (
                  <span class="rin-nav-icon" aria-hidden="true">
                    {item.iconSvg ? (
                      <RawHtml html={item.iconSvg} />
                    ) : (
                      <img src={item.iconUrl} alt="" decoding="async" />
                    )}
                  </span>
                ) : null}
                {iconOnly ? <span class="rin-nav-label-sr">{item.label}</span> : item.label}
              </a>
            );
          })}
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
