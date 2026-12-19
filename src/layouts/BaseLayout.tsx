import { buildLocalizedPath } from "@openrin/i18n/routing";
import {
  cx,
  InlineScript,
  type SsrNode,
  type ThemeRenderContext,
  type ThemeSiteViewModel,
} from "@openrin/theme-sdk";
import { ShiueFooter } from "../components/ShiueFooter.tsx";
import { ShiueHead } from "../components/ShiueHead.tsx";
import { ShiueHeader } from "../components/ShiueHeader.tsx";
import { BODY_ENHANCE_SCRIPT, HEADER_ENHANCE_SCRIPT } from "../components/ShiueThemeScript.ts";
import { getShiueLabels } from "../labels.ts";

type ShiueRenderContext = ThemeRenderContext & {
  pageBanner?: SsrNode;
  pageBeforeMain?: SsrNode;
  pageSidebarLeft?: SsrNode;
  pageSidebarRight?: SsrNode;
  pageAfterMain?: SsrNode;
  footerExtra?: SsrNode;
};

interface Props {
  site: ThemeSiteViewModel;
  render: ShiueRenderContext;
  headerActions?: SsrNode;
  title?: string;
  description?: string;
  ogImage?: string;
  ogType?: "website" | "article";
  hasMath?: boolean;
  canonicalPath?: string;
  isFeed?: boolean;
  children?: SsrNode;
}

export function BaseLayout({
  site,
  render,
  headerActions,
  title,
  description,
  ogImage,
  ogType = "website",
  hasMath = false,
  canonicalPath,
  isFeed = false,
  children,
}: Props) {
  const labels = getShiueLabels(site.locale);
  const rssHref = buildLocalizedPath("/rss.xml", site.locale, site.defaultLocale);
  const homeHref = buildLocalizedPath("/", site.locale, site.defaultLocale);
  const hasSidebarLeft = Boolean(render.pageSidebarLeft);
  const hasSidebarRight = Boolean(render.pageSidebarRight);
  const hasSidebars = hasSidebarLeft || hasSidebarRight;
  const mainBody: SsrNode =
    render.pageBeforeMain || render.pageAfterMain ? (
      <>
        {render.pageBeforeMain ? (
          <div class="rin-slot-before-main">{render.pageBeforeMain}</div>
        ) : null}
        {children}
        {render.pageAfterMain ? (
          <div class="rin-slot-after-main">{render.pageAfterMain}</div>
        ) : null}
      </>
    ) : (
      (children ?? null)
    );

  return (
    <html
      lang={site.locale}
      class="theme-shiue"
      data-color-mode="light"
      data-color-preference="auto"
    >
      <ShiueHead
        site={site}
        render={render}
        title={title}
        description={description}
        ogImage={ogImage}
        ogType={ogType}
        hasMath={hasMath}
        canonicalPath={canonicalPath}
        rssHref={rssHref}
      />
      <body>
        <a class="shiue-skip-link" href="#main">
          {labels.skipToContent}
        </a>

        <ShiueHeader
          site={site}
          labels={labels}
          homeHref={homeHref}
          headerActions={headerActions}
        />
        <InlineScript code={HEADER_ENHANCE_SCRIPT} />

        {render.pageBanner ? (
          <div class="rin-slot-banner shiue-slot-banner">{render.pageBanner}</div>
        ) : null}

        <main
          id="main"
          class={cx(
            "shiue-main",
            isFeed && "shiue-main--feed",
            hasSidebars && "shiue-main--slotted",
          )}
          tabindex={-1}
        >
          {hasSidebars ? (
            <div
              class="rin-slot-layout shiue-slot-layout"
              data-has-left={hasSidebarLeft ? "true" : undefined}
              data-has-right={hasSidebarRight ? "true" : undefined}
            >
              {hasSidebarLeft ? (
                <aside class="rin-slot-sidebar rin-slot-sidebar--left">
                  {render.pageSidebarLeft}
                </aside>
              ) : null}
              <div class="rin-slot-main">{mainBody}</div>
              {hasSidebarRight ? (
                <aside class="rin-slot-sidebar rin-slot-sidebar--right">
                  {render.pageSidebarRight}
                </aside>
              ) : null}
            </div>
          ) : (
            mainBody
          )}
        </main>

        <ShiueFooter site={site} rssHref={rssHref} footerExtra={render.footerExtra} />

        <InlineScript code={BODY_ENHANCE_SCRIPT} />
        {render.bodyEndAssets}
        {render.bodyEndExtra}
      </body>
    </html>
  );
}
