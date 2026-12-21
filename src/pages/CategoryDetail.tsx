import { buildLocalizedPath } from "@openrin/i18n/routing";
import { Icon, RinEmptyState, type ThemePageProps } from "@openrin/theme-sdk";
import { ChevronRight, Folder } from "lucide";
import { PostCard } from "../components/PostCard.tsx";
import { ShiuePagination } from "../components/ShiuePagination.tsx";
import { getShiueLabels } from "../labels.ts";
import { BaseLayout } from "../layouts/BaseLayout.tsx";
import type { CategoryDetailPageViewModel } from "../types.ts";

export function CategoryDetail({
  model,
  slots,
  render,
}: ThemePageProps<CategoryDetailPageViewModel>) {
  const { site, category, ancestors, children, entries, total, page, pageSize } = model;
  const labels = getShiueLabels(site.locale);
  const enableMasonry = site.themeSettings.enableMasonry !== false;
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
  const paginationOpts = {
    basePath: `/categories/${category.slug}`,
    locale: site.locale,
    defaultLocale: site.defaultLocale,
  };

  return (
    <BaseLayout
      site={site}
      render={render}
      headerActions={slots.headerActions}
      title={category.name}
      description={category.description || undefined}
      isFeed={true}
    >
      <nav aria-label="Breadcrumb" class="shiue-category-breadcrumb">
        <a
          href={buildLocalizedPath("/categories", site.locale, site.defaultLocale)}
          class="shiue-category-crumb"
        >
          {labels.allCategories}
        </a>
        {ancestors.map((ancestor) => (
          <>
            <Icon icon={ChevronRight} size={13} class="shiue-category-crumb-sep" />
            <a
              href={buildLocalizedPath(
                `/categories/${ancestor.slug}`,
                site.locale,
                site.defaultLocale,
              )}
              class="shiue-category-crumb"
            >
              {ancestor.name}
            </a>
          </>
        ))}
        <Icon icon={ChevronRight} size={13} class="shiue-category-crumb-sep" />
        <span class="shiue-category-crumb-current" aria-current="page">
          {category.name}
        </span>
      </nav>

      <header class="shiue-page-heading shiue-page-heading--terms">
        <h1 class="shiue-category-heading-title">
          <Icon icon={Folder} size={26} class="shiue-category-icon" />
          <span>{category.name}</span>
        </h1>
        <p>{site.t("archive.postCount", { count: total })}</p>
        <a href={buildLocalizedPath("/categories", site.locale, site.defaultLocale)}>
          {labels.allCategories} →
        </a>
      </header>

      {category.description ? (
        <p class="shiue-category-detail-desc">{category.description}</p>
      ) : null}

      {children.length > 0 ? (
        <div class="shiue-term-list shiue-category-subpills">
          {children.map((child) => (
            <a
              href={buildLocalizedPath(
                `/categories/${child.slug}`,
                site.locale,
                site.defaultLocale,
              )}
            >
              <span class="shiue-category-subpill-name">
                <Icon icon={Folder} size={13} class="shiue-category-icon" />
                <span>{child.name}</span>
              </span>
              <span class="shiue-term-count">{child.postCount}</span>
            </a>
          ))}
        </div>
      ) : null}

      {entries.length === 0 ? (
        <RinEmptyState title={labels.categoriesEmptyDetail} />
      ) : (
        <>
          <section
            class="shiue-article-list"
            data-shiue-masonry={enableMasonry ? "" : undefined}
            aria-label={category.name}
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
