import { RinEmptyState, type ThemePageProps } from "@openrin/theme-sdk";
import { PostCard } from "../components/PostCard.tsx";
import { ShiuePagination } from "../components/ShiuePagination.tsx";
import { BaseLayout } from "../layouts/BaseLayout.tsx";
import type { TagDetailPageViewModel } from "../types.ts";

export function TagDetail({ model, slots, render }: ThemePageProps<TagDetailPageViewModel>) {
  const { site, tagName, tagSlug, entries } = model;
  const title = `# ${tagName}`;
  const enableMasonry = site.themeSettings.enableMasonry !== false;
  const total = model.total ?? entries.length;
  const page = model.page ?? 1;
  const pageSize = model.pageSize ?? 10;
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
  const paginationOpts = {
    basePath: `/tags/${encodeURIComponent(tagSlug)}`,
    locale: site.locale,
    defaultLocale: site.defaultLocale,
  };

  return (
    <BaseLayout
      site={site}
      render={render}
      headerActions={slots.headerActions}
      title={site.t("tags.detailTitle", { tag: tagName })}
      isFeed={true}
    >
      <header class="shiue-page-heading">
        <h1>
          <span class="shiue-heading-hash">#</span> {tagName}
        </h1>
        <p>{site.t("archive.postCount", { count: total })}</p>
      </header>

      {entries.length === 0 ? (
        <RinEmptyState title={site.t("tags.emptyDetail")} />
      ) : (
        <>
          <section
            class="shiue-article-list"
            data-shiue-masonry={enableMasonry ? "" : undefined}
            aria-label={title}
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
            hrefTarget={paginationOpts}
          />
        </>
      )}
    </BaseLayout>
  );
}
