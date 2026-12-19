import { buildPaginationHref, RinEmptyState, type ThemePageProps } from "@openrin/theme-sdk";
import type { TagDetailPageViewModel } from "../types.ts";
import { PostCard } from "../components/PostCard.tsx";
import { BaseLayout } from "../layouts/BaseLayout.tsx";

export function TagDetail({ model, slots, render }: ThemePageProps<TagDetailPageViewModel>) {
  const { site, tagName, tagSlug, entries } = model;
  const title = `# ${tagName}`;
  const enableMasonry = site.themeSettings.enableMasonry !== false;
  const total = model.total ?? entries.length;
  const page = model.page ?? 1;
  const pageSize = model.pageSize ?? 10;
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
  const pageNumbers = Array.from({ length: totalPages }, (_, idx) => idx + 1);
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

          {totalPages > 1 ? (
            <nav class="shiue-pagination" aria-label="Pagination">
              {page > 1 ? (
                <a
                  class="shiue-pagination-step"
                  href={buildPaginationHref(page - 1, paginationOpts)}
                  rel="prev"
                >
                  ← {site.t("entry.prevPage")}
                </a>
              ) : (
                <span class="shiue-pagination-step" aria-disabled="true">
                  ← {site.t("entry.prevPage")}
                </span>
              )}

              <ol class="shiue-page-numbers">
                {pageNumbers.map((num) => (
                  <li>
                    {num === page ? (
                      <span class="shiue-page-number" aria-current="page">
                        {num}
                      </span>
                    ) : (
                      <a
                        class="shiue-page-number"
                        href={buildPaginationHref(num, paginationOpts)}
                      >
                        {num}
                      </a>
                    )}
                  </li>
                ))}
              </ol>

              {page < totalPages ? (
                <a
                  class="shiue-pagination-step"
                  href={buildPaginationHref(page + 1, paginationOpts)}
                  rel="next"
                >
                  {site.t("entry.nextPage")} →
                </a>
              ) : (
                <span class="shiue-pagination-step" aria-disabled="true">
                  {site.t("entry.nextPage")} →
                </span>
              )}
            </nav>
          ) : null}
        </>
      )}
    </BaseLayout>
  );
}
