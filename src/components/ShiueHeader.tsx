import type { SsrNode, ThemeSiteViewModel } from "@openrin/theme-sdk";
import type { ShiueLabels } from "../labels.ts";

interface Props {
  site: ThemeSiteViewModel;
  labels: ShiueLabels;
  homeHref: string;
  headerActions?: SsrNode;
}

export function ShiueHeader({ site, labels, homeHref, headerActions }: Props) {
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
          {site.navItems.map((item) => (
            <a
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              target={item.external ? "_blank" : undefined}
              rel={item.external ? "noopener noreferrer" : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {headerActions}
      </div>
    </header>
  );
}
