import { RinEmptyState, type ThemePageProps } from "@openrin/theme-sdk";
import { PostCard } from "../components/PostCard.tsx";
import { ShiuePagination } from "../components/ShiuePagination.tsx";
import { getShiueLabels } from "../labels.ts";
import { BaseLayout } from "../layouts/BaseLayout.tsx";
import type { HomePageViewModel } from "../types.ts";

export function Home({ model, slots, render }: ThemePageProps<HomePageViewModel>) {
  const { site, entries, total, page, pageSize } = model;
  const labels = getShiueLabels(site.locale);
  const enableMasonry = site.themeSettings.enableMasonry !== false;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <BaseLayout site={site} render={render} headerActions={slots.headerActions} isFeed={true}>
      {!site.initialized ? (
        <div class="shiue-setup-banner">
          <h2>{site.t("entry.setupBannerTitle")}</h2>
          {site.embeddedAdminEnabled ? (
            <a class="shiue-pill-button" href="/admin/setup">
              {site.t("entry.setupBannerAction")}
            </a>
          ) : null}
        </div>
      ) : null}

      <h1 class="shiue-page-heading">{labels.articlesHeading}</h1>

      {entries.length === 0 ? (
        <RinEmptyState title={site.t("entry.emptyPosts")} />
      ) : (
        <>
          <section
            class="shiue-article-list"
            data-shiue-masonry={enableMasonry ? "" : undefined}
            aria-label={labels.articlesHeading}
          >
            {entries.map((entry, idx) => (
              <PostCard entry={entry} site={site} eager={idx === 0 && Boolean(entry.coverImage)} />
            ))}
          </section>

          <ShiuePagination
            page={page}
            totalPages={totalPages}
            prevLabel={site.t("entry.prevPage")}
            nextLabel={site.t("entry.nextPage")}
            hrefTarget={site}
          />
        </>
      )}
    </BaseLayout>
  );
}
