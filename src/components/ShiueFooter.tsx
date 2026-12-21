import { RawHtml, type SsrNode, type ThemeSiteViewModel } from "@openrin/theme-sdk";

interface Props {
  site: ThemeSiteViewModel;
  rssHref: string;
  footerExtra?: SsrNode;
}

export function ShiueFooter({ site, rssHref, footerExtra }: Props) {
  const footerSince =
    typeof site.themeSettings.footerSince === "string" && site.themeSettings.footerSince.trim()
      ? site.themeSettings.footerSince.trim()
      : "2020";
  const currentYear = String(new Date().getFullYear());
  const yearRange = footerSince === currentYear ? currentYear : `${footerSince}–${currentYear}`;
  const showAdminLink = site.embeddedAdminEnabled && site.themeSettings.showAdminEntry !== false;
  const rawVersion =
    (site as ThemeSiteViewModel & { appVersion?: string }).appVersion?.trim() ?? "";
  const versionLabel = rawVersion
    ? rawVersion.startsWith("v")
      ? rawVersion
      : `v${rawVersion}`
    : "";

  return (
    <footer class="shiue-footer">
      <div class="shiue-footer-meta">
        {site.footerHtml ? (
          <div class="shiue-footer-custom">
            <RawHtml html={site.footerHtml} />
          </div>
        ) : null}
        {footerExtra ? <div class="rin-slot-footer-extra">{footerExtra}</div> : null}
        <p class="shiue-footer-copyright">
          © {yearRange} {site.siteName}
          <span class="shiue-footer-dot" aria-hidden="true">
            ·
          </span>
          <span>{versionLabel ? `Rin ${versionLabel} / Shiue` : "Rin / Shiue"}</span>
          <span class="shiue-footer-dot" aria-hidden="true">
            ·
          </span>
          <a href={rssHref}>RSS</a>
          {showAdminLink ? (
            <>
              <span class="shiue-footer-dot" aria-hidden="true">
                ·
              </span>
              <a href="/admin/">{site.t("nav.admin")}</a>
            </>
          ) : null}
        </p>
      </div>
    </footer>
  );
}
