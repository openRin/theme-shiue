import { buildLocalizedPath } from "@openrin/i18n/routing";
import { RinEmptyState, type ThemePageProps } from "@openrin/theme-sdk";
import { BaseLayout } from "../layouts/BaseLayout.tsx";
import { formatDateInTz, resolveSiteTimeZone } from "../lib/format-time.ts";
import type { ArchivePageViewModel } from "../types.ts";

export function Archive({ model, slots, render }: ThemePageProps<ArchivePageViewModel>) {
  const { site, groups } = model;
  const tz = resolveSiteTimeZone(site);

  return (
    <BaseLayout
      site={site}
      render={render}
      headerActions={slots.headerActions}
      title={site.t("archive.title")}
      description={site.t("archive.subtitle")}
    >
      <h1 class="shiue-page-heading">{site.t("archive.title")}</h1>

      {groups.length === 0 ? (
        <RinEmptyState title={site.t("archive.empty")} />
      ) : (
        groups.map((group) => (
          <section class="shiue-timeline-year" id={`year-${group.year}`}>
            <h2>
              {group.year}
              <span>{site.t("archive.postCount", { count: group.entries.length })}</span>
            </h2>
            <ul>
              {group.entries.map((entry) => {
                const rawDate = entry.publishedAt ?? entry.updatedAt;
                const dateText = formatDateInTz(rawDate, tz).slice(5, 10).replace("-", "/");
                const href = buildLocalizedPath(
                  entry.path ?? `/post/${entry.slug}`,
                  site.locale,
                  site.defaultLocale,
                );
                return (
                  <li>
                    <time datetime={rawDate}>{dateText}</time>
                    <a href={href}>{entry.title}</a>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </BaseLayout>
  );
}
