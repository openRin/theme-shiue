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
import { BODY_ENHANCE_SCRIPT } from "../components/ShiueThemeScript.ts";
import { getShiueLabels } from "../labels.ts";

interface Props {
  site: ThemeSiteViewModel;
  render: ThemeRenderContext;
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

        <main id="main" class={cx("shiue-main", isFeed && "shiue-main--feed")} tabindex={-1}>
          {children}
        </main>

        <ShiueFooter site={site} rssHref={rssHref} />

        <InlineScript code={BODY_ENHANCE_SCRIPT} />
        {render.bodyEndAssets}
        {render.bodyEndExtra}
      </body>
    </html>
  );
}
