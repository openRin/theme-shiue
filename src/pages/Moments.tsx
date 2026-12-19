import { buildPaginationHref, RawHtml, RinEmptyState, type ThemePageProps } from "@openrin/theme-sdk";
import { BaseLayout } from "../layouts/BaseLayout.tsx";
import { formatDateTimeInTz, resolveSiteTimeZone } from "../lib/format-time.ts";
import type { MomentsPageViewModel } from "../types.ts";

function mediaGridLayout(count: number): "single" | "two" | "three" {
  if (count <= 1) return "single";
  if (count === 2 || count === 4) return "two";
  return "three";
}

function authorInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
}

export function Moments({ model, slots, render }: ThemePageProps<MomentsPageViewModel>) {
  const { site, moments } = model;
  const tz = resolveSiteTimeZone(site);
  const total = model.total ?? moments.length;
  const page = Math.max(1, model.page ?? 1);
  const pageSize = Math.max(1, model.pageSize ?? 20);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const pageNumbers = Array.from({ length: totalPages }, (_, idx) => idx + 1);
  const paginationOpts = {
    basePath: "/moments",
    locale: site.locale,
    defaultLocale: site.defaultLocale,
  };

  const hasCode = moments.some((m) => m.renderedHtml.includes("<pre"));
  const hasMath = moments.some(
    (m) => m.renderedHtml.includes("data-rin-math=") || m.renderedHtml.includes('class="katex'),
  );
  const hasMermaid = moments.some((m) => m.renderedHtml.includes('data-language="mermaid"'));
  const hasImages = moments.some((m) => m.media.length > 0 || m.renderedHtml.includes("<img"));
  const needsProseEnhance = hasCode || hasMath || hasMermaid || hasImages;

  return (
    <BaseLayout
      site={site}
      render={render}
      headerActions={slots.headerActions}
      title={site.t("moments.title")}
      description={site.t("moments.subtitle")}
    >
      <h1 class="shiue-page-heading">{site.t("moments.title")}</h1>

      {moments.length === 0 ? (
        <RinEmptyState title={site.t("moments.empty")} />
      ) : (
        <section class="shiue-moments-feed" aria-label={site.t("moments.title")}>
          {moments.map((moment) => {
            const layout = mediaGridLayout(moment.media.length);
            return (
              <article class="shiue-moment-item" data-rin-lightbox-group="">
                <div class="shiue-moment-avatar" aria-hidden="true">
                  {moment.authorAvatar ? (
                    <img src={moment.authorAvatar} alt={moment.authorName} loading="lazy" />
                  ) : (
                    <span>{authorInitial(moment.authorName)}</span>
                  )}
                </div>

                <div class="shiue-moment-body">
                  <div class="shiue-moment-author">{moment.authorName}</div>

                  {moment.renderedHtml.trim() ? (
                    <div class="rin-prose shiue-prose shiue-moment-prose">
                      <RawHtml html={moment.renderedHtml} />
                    </div>
                  ) : null}

                  {moment.media.length > 0 ? (
                    <div class="shiue-moment-media-grid" data-layout={layout}>
                      {moment.media.map((url) => (
                        <img
                          src={url}
                          alt=""
                          loading="lazy"
                          class="shiue-moment-media"
                          data-rin-lightbox-target=""
                        />
                      ))}
                    </div>
                  ) : null}

                  <footer class="shiue-moment-footer">
                    <time datetime={moment.createdAt} class="shiue-moment-time">
                      {formatDateTimeInTz(moment.createdAt, tz)}
                    </time>
                  </footer>
                </div>
              </article>
            );
          })}
        </section>
      )}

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
                  <a class="shiue-page-number" href={buildPaginationHref(num, paginationOpts)}>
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

      {needsProseEnhance ? (
        <div
          hidden
          data-rin-prose-enhance=""
          data-copy-label={site.t("entry.copyCode")}
          data-copied-label={site.t("entry.copiedCode")}
          data-has-code={hasCode}
          data-has-math={hasMath}
          data-has-mermaid={hasMermaid}
          data-has-images={hasImages}
        />
      ) : null}
    </BaseLayout>
  );
}
