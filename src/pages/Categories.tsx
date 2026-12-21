import { buildLocalizedPath } from "@openrin/i18n/routing";
import {
  Icon,
  RinEmptyState,
  type ThemePageProps,
  type ThemeSiteViewModel,
} from "@openrin/theme-sdk";
import { CornerDownRight, Folder } from "lucide";
import { getShiueLabels } from "../labels.ts";
import { BaseLayout } from "../layouts/BaseLayout.tsx";
import type { CategoriesPageViewModel, CategoryDTO } from "../types.ts";

const MAX_RENDER_DEPTH = 32;

function countAllNodes(
  nodes: readonly CategoryDTO[],
  visited = new Set<number>(),
  depth = 0,
): number {
  let total = 0;
  for (const node of nodes) {
    if (visited.has(node.id)) continue;
    visited.add(node.id);
    total += 1;
    if (depth < MAX_RENDER_DEPTH && node.children?.length) {
      total += countAllNodes(node.children, visited, depth + 1);
    }
  }
  return total;
}

function renderChildNodes(
  nodes: readonly CategoryDTO[],
  site: ThemeSiteViewModel,
  depth: number,
  visited = new Set<number>(),
) {
  if (depth > MAX_RENDER_DEPTH) return null;
  return nodes.map((child) => {
    if (visited.has(child.id)) return null;
    visited.add(child.id);
    const indentLevel = Math.min(depth - 1, 6);
    return (
      <div class="shiue-category-branch">
        <a
          href={buildLocalizedPath(`/categories/${child.slug}`, site.locale, site.defaultLocale)}
          class="shiue-category-subrow"
          style={indentLevel > 0 ? `padding-left: ${indentLevel * 18}px;` : undefined}
        >
          <span class="shiue-category-subname">
            <Icon icon={CornerDownRight} size={13} class="shiue-category-subicon" />
            <span>{child.name}</span>
          </span>
          <span class="shiue-term-count">
            {site.t("archive.postCount", { count: child.postCount })}
          </span>
        </a>
        {child.children?.length && depth < MAX_RENDER_DEPTH
          ? renderChildNodes(child.children, site, depth + 1, visited)
          : null}
      </div>
    );
  });
}

export function Categories({ model, slots, render }: ThemePageProps<CategoriesPageViewModel>) {
  const { site, categories, flatCategories } = model;
  const labels = getShiueLabels(site.locale);
  const totalCount = flatCategories ? flatCategories.length : countAllNodes(categories);

  return (
    <BaseLayout
      site={site}
      render={render}
      headerActions={slots.headerActions}
      title={labels.categoriesTitle}
      description={labels.categoriesSubtitle}
    >
      <header class="shiue-page-heading shiue-page-heading--terms">
        <h1>{labels.categoriesTitle}</h1>
        <p>{labels.categoriesCount(totalCount)}</p>
        <a href={buildLocalizedPath("/archive", site.locale, site.defaultLocale)}>
          {labels.browseTags} →
        </a>
      </header>

      {categories.length === 0 ? (
        <RinEmptyState title={labels.categoriesEmpty} />
      ) : (
        <div class="shiue-category-list">
          {categories.map((cat) => (
            <section class="shiue-category-card">
              <a
                href={buildLocalizedPath(
                  `/categories/${cat.slug}`,
                  site.locale,
                  site.defaultLocale,
                )}
                class="shiue-category-head"
              >
                <span class="shiue-category-name">
                  <Icon icon={Folder} size={17} class="shiue-category-icon" />
                  <h2>{cat.name}</h2>
                </span>
                <span class="shiue-term-count">
                  {site.t("archive.postCount", { count: cat.postCount })}
                </span>
              </a>

              {cat.description ? <p class="shiue-category-desc">{cat.description}</p> : null}

              {cat.children && cat.children.length > 0 ? (
                <div class="shiue-category-children">{renderChildNodes(cat.children, site, 1)}</div>
              ) : null}
            </section>
          ))}
        </div>
      )}
    </BaseLayout>
  );
}
