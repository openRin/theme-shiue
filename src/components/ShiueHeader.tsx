import { RawHtml, type SsrNode, type ThemeNavItem, type ThemeSiteViewModel } from "@openrin/theme-sdk";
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

  return (
    <header class="shiue-header">
      <a class="shiue-site-name" href={homeHref}>
        {site.siteName}
      </a>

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
        </nav>

        {headerActions}
      </div>
    </header>
  );
}
