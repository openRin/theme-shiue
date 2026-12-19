import { buildLocalizedPath } from "@openrin/i18n/routing";
import { Icon, type ThemeSiteViewModel } from "@openrin/theme-sdk";
import { Folder, Lock } from "lucide";
import { getShiueLabels } from "../labels.ts";
import { formatDateInTz, resolveSiteTimeZone } from "../lib/format-time.ts";
import type { EntrySummaryDTO } from "../types.ts";

interface Props {
  entry: EntrySummaryDTO;
  site: ThemeSiteViewModel;
  eager?: boolean;
}

export function PostCard({ entry, site, eager = false }: Props) {
  const labels = getShiueLabels(site.locale);
  const href = buildLocalizedPath(
    entry.path ?? `/post/${entry.slug}`,
    site.locale,
    site.defaultLocale,
  );
  const tz = resolveSiteTimeZone(site);
  const dateText = formatDateInTz(entry.publishedAt ?? entry.updatedAt, tz);
  const visibleTags = entry.tags.slice(0, 2);
  const showCover = site.themeSettings.showCoverInList !== false;
  const blurhashEnabled = (site as { blurhashEnabled?: boolean }).blurhashEnabled !== false;
  const rawCoverBlurhash = (entry as { coverBlurhash?: string | null }).coverBlurhash;
  const coverBlurhash =
    blurhashEnabled && typeof rawCoverBlurhash === "string" && rawCoverBlurhash.trim().length > 0
      ? rawCoverBlurhash.trim()
      : undefined;

  return (
    <article class="shiue-post-card">
      {showCover && entry.coverImage ? (
        <a class="shiue-card-cover" href={href} tabindex={-1} aria-hidden="true">
          <img
            src={entry.coverImage}
            alt=""
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            data-rin-blurhash={coverBlurhash}
            data-rin-blurhash-mode={coverBlurhash ? "cover" : undefined}
          />
        </a>
      ) : null}

      <div class="shiue-card-body">
        <div class="shiue-card-taxonomy">
          {entry.pinned ? <span class="shiue-pin-pill">{site.t("entry.pinned")}</span> : null}
          {entry.isProtected ? (
            <span class="shiue-protected-pill">
              <Icon icon={Lock} size={11} />
              <span>{labels.protectedBadge}</span>
            </span>
          ) : null}
          {entry.category ? (
            <a
              class="shiue-category-badge"
              href={buildLocalizedPath(
                `/categories/${entry.category.slug}`,
                site.locale,
                site.defaultLocale,
              )}
            >
              <Icon icon={Folder} size={11} />
              <span>{entry.category.name}</span>
            </a>
          ) : null}
          {visibleTags.length > 0 ? (
            visibleTags.map((tag) => (
              <a href={buildLocalizedPath(`/tags/${tag.slug}`, site.locale, site.defaultLocale)}>
                # {tag.name}
              </a>
            ))
          ) : !entry.category ? (
            <span>{site.siteName}</span>
          ) : null}
        </div>

        <h2 class="shiue-card-title">
          <a href={href}>{entry.title}</a>
        </h2>

        {entry.summary ? <p class="shiue-card-summary">{entry.summary}</p> : null}

        <div class="shiue-card-meta">
          <time datetime={entry.publishedAt ?? entry.updatedAt}>{dateText}</time>
          {entry.isProtected ? null : (
            <span>{site.t("entry.readingTime", { minutes: entry.readingTimeMinutes })}</span>
          )}
        </div>
      </div>
    </article>
  );
}
