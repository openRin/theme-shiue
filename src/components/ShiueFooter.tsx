import { RawHtml, type ThemeSiteViewModel } from "@openrin/theme-sdk";

interface Props {
  site: ThemeSiteViewModel;
  rssHref: string;
}

export function ShiueFooter({ site, rssHref }: Props) {
  const footerSince =
    typeof site.themeSettings.footerSince === "string" && site.themeSettings.footerSince.trim()
      ? site.themeSettings.footerSince.trim()
      : "2020";
  const currentYear = String(new Date().getFullYear());
  const yearRange = footerSince === currentYear ? currentYear : `${footerSince}–${currentYear}`;

  return (
    <footer class="shiue-footer">
      <div class="shiue-footer-meta">
        <p>
          © {yearRange} {site.siteName}
          <span class="shiue-footer-dot" aria-hidden="true">
            ·
          </span>
          <span>Rin / Shiue</span>
          <span class="shiue-footer-dot" aria-hidden="true">
            ·
          </span>
          <a href={rssHref}>RSS</a>
          {site.embeddedAdminEnabled ? (
            <>
              <span class="shiue-footer-dot" aria-hidden="true">
                ·
              </span>
              <a href="/admin/">{site.t("nav.admin")}</a>
            </>
          ) : null}
        </p>
        {site.footerHtml ? (
          <div class="shiue-footer-custom">
            <RawHtml html={site.footerHtml} />
          </div>
        ) : null}
      </div>
    </footer>
  );
}
