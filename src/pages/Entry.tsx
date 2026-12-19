import { LOCALE_LABELS } from "@openrin/contracts/lite";
import { buildLocalizedPath } from "@openrin/i18n/routing";
import { Icon, RawHtml, type ThemePageProps } from "@openrin/theme-sdk";
import { Folder, Lock } from "lucide";
import { EntryLockCard } from "../components/EntryLockCard.tsx";
import { getShiueLabels } from "../labels.ts";
import { BaseLayout } from "../layouts/BaseLayout.tsx";
import type { EntryPageSlots, EntryPageViewModel } from "../types.ts";

const IMG_SRC_RE = /<img\b[^>]*?\ssrc=(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi;

function normalizeImageComparable(raw: string): { host: string | null; pathname: string } | null {
  const cleaned = raw.trim().replace(/&amp;/gi, "&").split("#")[0]?.trim() ?? "";
  if (!cleaned) return null;
  const isRelative = !cleaned.startsWith("//") && !/^[a-z][a-z0-9+.-]*:/i.test(cleaned);
  try {
    const parsed = new URL(cleaned, "https://rin.local");
    let pathname = parsed.pathname;
    try {
      pathname = decodeURIComponent(pathname);
    } catch {
      // Keep raw pathname if percent-encoding is malformed
    }
    if (pathname.length > 1 && pathname.endsWith("/")) {
      pathname = pathname.slice(0, -1);
    }
    return { host: isRelative ? null : parsed.host.toLowerCase(), pathname };
  } catch {
    return null;
  }
}

export function isCoverDuplicatedInProse(coverImage: string, renderedHtml: string): boolean {
  if (!coverImage || !renderedHtml) return false;
  const cover = normalizeImageComparable(coverImage);
  if (!cover) return false;
  for (const match of renderedHtml.matchAll(IMG_SRC_RE)) {
    const src = match[1] ?? match[2] ?? match[3] ?? "";
    if (!src) continue;
    const bodyImg = normalizeImageComparable(src);
    if (!bodyImg) continue;
    if (cover.pathname !== bodyImg.pathname) continue;
    if (cover.host !== null && bodyImg.host !== null && cover.host !== bodyImg.host) continue;
    return true;
  }
  return false;
}

export function Entry({
  model,
  slots,
  render,
}: ThemePageProps<EntryPageViewModel, EntryPageSlots>) {
  const { site, entry } = model;
  const labels = getShiueLabels(site.locale);
  const isProtected = Boolean(entry.isProtected);
  const hasToc = !isProtected && entry.toc.length > 1;
  const showCover =
    !isProtected &&
    site.themeSettings.showCoverInEntry === true &&
    Boolean(entry.coverImage) &&
    !isCoverDuplicatedInProse(entry.coverImage!, entry.renderedHtml);
  const publishedDate = (entry.publishedAt ?? entry.updatedAt).slice(0, 10);
  const updatedDate = entry.updatedAt.slice(0, 10);
  const licenseName =
    typeof site.themeSettings.articleLicense === "string" &&
    site.themeSettings.articleLicense.trim()
      ? site.themeSettings.articleLicense.trim()
      : "CC BY-NC-SA 4.0";
  const licenseUrl =
    typeof site.themeSettings.articleLicenseUrl === "string" &&
    /^https?:\/\//.test(site.themeSettings.articleLicenseUrl.trim())
      ? site.themeSettings.articleLicenseUrl.trim()
      : "https://creativecommons.org/licenses/by-nc-sa/4.0/";
  const minTocDepth = entry.toc.reduce(
    (min, item) => Math.min(min, item.depth),
    Number.POSITIVE_INFINITY,
  );
  const hasAfterProse =
    slots.afterProse != null &&
    slots.afterProse !== false &&
    slots.afterProse !== "" &&
    (!Array.isArray(slots.afterProse) || slots.afterProse.length > 0);

  return (
    <BaseLayout
      site={site}
      render={render}
      headerActions={slots.headerActions}
      title={entry.title}
      description={entry.summary}
      ogImage={entry.coverImage ?? undefined}
      ogType="article"
      hasMath={entry.features.hasMath}
    >
      <div class="shiue-reading-layout">
        <div class="shiue-reading-column">
          <article>
            {entry.isFallbackLocale ? (
              <div class="shiue-ai-callout">
                <p>
                  {site.t("entry.untranslatedNotice", {
                    requested: LOCALE_LABELS[entry.requestedLocale],
                    resolved: LOCALE_LABELS[entry.locale],
                  })}
                </p>
              </div>
            ) : null}

            <header class="shiue-article-heading">
              <div class="shiue-article-meta">
                <time datetime={publishedDate}>
                  {site.t("entry.publishedOn")} {publishedDate}
                </time>
                {updatedDate !== publishedDate ? (
                  <time datetime={updatedDate}>
                    {site.t("entry.updatedOn")} {updatedDate}
                  </time>
                ) : null}
                {isProtected ? (
                  <span class="shiue-entry-protected-badge">
                    <Icon icon={Lock} size={12} />
                    <span>{labels.protectedBadge}</span>
                  </span>
                ) : (
                  <span>{site.t("entry.readingTime", { minutes: entry.readingTimeMinutes })}</span>
                )}
                {entry.category ? (
                  <a
                    href={buildLocalizedPath(
                      `/categories/${entry.category.slug}`,
                      site.locale,
                      site.defaultLocale,
                    )}
                    class="shiue-category-badge"
                  >
                    <Icon icon={Folder} size={12} />
                    <span>{entry.category.name}</span>
                  </a>
                ) : null}
                {slots.entryMeta}
                <span
                  class="shiue-entry-admin-actions"
                  data-rin-entry-admin-actions=""
                  data-entry-id={String(entry.id)}
                  data-entry-pinned={entry.pinned ? "1" : "0"}
                  data-entry-slug={entry.slug}
                />
              </div>

              <h1>{entry.title}</h1>

              {entry.tags.length > 0 ? (
                <div class="shiue-article-tags">
                  {entry.tags.map((tag) => (
                    <a
                      href={buildLocalizedPath(
                        `/tags/${tag.slug}`,
                        site.locale,
                        site.defaultLocale,
                      )}
                    >
                      # {tag.name}
                    </a>
                  ))}
                </div>
              ) : null}
            </header>

            {showCover && entry.coverImage ? (
              <figure class="shiue-entry-cover">
                <img src={entry.coverImage} alt={entry.title} decoding="async" />
              </figure>
            ) : null}

            {!isProtected && entry.aiSummary && site.modules["ai-summary"] ? (
              <aside class="shiue-ai-callout">
                <div class="shiue-ai-callout-title">{site.t("entry.aiSummaryTitle")}</div>
                <p>{entry.aiSummary}</p>
              </aside>
            ) : isProtected && site.modules["ai-summary"] ? (
              <aside class="shiue-ai-callout" data-rin-ai-summary="" hidden>
                <div class="shiue-ai-callout-title">{site.t("entry.aiSummaryTitle")}</div>
                <p class="classic-ai-summary-body" />
              </aside>
            ) : null}

            {hasToc ? (
              <details class="shiue-mobile-toc">
                <summary>{labels.tocLabel}</summary>
                <nav aria-label={labels.tocLabel}>
                  <ul class="shiue-toc-list">
                    {entry.toc.map((item) => (
                      <li
                        style={`padding-left: ${Math.min(Math.max(0, item.depth - minTocDepth), 3) * 14}px`}
                      >
                        <a href={`#${item.id}`}>{item.text}</a>
                      </li>
                    ))}
                  </ul>
                </nav>
              </details>
            ) : isProtected ? (
              <details class="shiue-mobile-toc" data-shiue-mobile-toc="" hidden>
                <summary>{labels.tocLabel}</summary>
                <nav aria-label={labels.tocLabel}>
                  <ul class="shiue-toc-list" />
                </nav>
              </details>
            ) : null}

            {slots.beforeContent ? (
              <div class="shiue-before-content">{slots.beforeContent}</div>
            ) : null}

            {isProtected ? (
              <EntryLockCard
                slug={entry.slug}
                passwordHint={entry.passwordHint}
                site={site}
                labels={labels}
              />
            ) : (
              <div class="rin-prose shiue-prose">
                <RawHtml html={entry.renderedHtml} />
              </div>
            )}

            {hasAfterProse ? (
              <div class="shiue-after-prose">{slots.afterProse}</div>
            ) : entry.type === "post" ? (
              <footer class="shiue-article-footer">
                <p>
                  {labels.licenseBefore}
                  <a href={licenseUrl} rel="license noopener noreferrer" target="_blank">
                    {licenseName}
                  </a>
                  {labels.licenseAfter}
                </p>
              </footer>
            ) : null}
          </article>

          {slots.afterContent ? <div class="shiue-after-content">{slots.afterContent}</div> : null}
        </div>

        {hasToc ? (
          <aside class="shiue-desktop-toc" aria-label={labels.tocLabel}>
            <div class="shiue-toc-panel">
              <p aria-hidden="true">{labels.tocShortLabel}</p>
              <nav aria-label={labels.tocLabel}>
                <ul class="shiue-toc-list">
                  {entry.toc.map((item) => (
                    <li
                      style={`padding-left: ${Math.min(Math.max(0, item.depth - minTocDepth), 3) * 12}px`}
                    >
                      <a href={`#${item.id}`}>{item.text}</a>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </aside>
        ) : isProtected ? (
          <aside
            class="shiue-desktop-toc"
            data-shiue-desktop-toc=""
            aria-label={labels.tocLabel}
            hidden
          >
            <div class="shiue-toc-panel">
              <p aria-hidden="true">{labels.tocShortLabel}</p>
              <nav aria-label={labels.tocLabel}>
                <ul class="shiue-toc-list" />
              </nav>
            </div>
          </aside>
        ) : null}
      </div>
    </BaseLayout>
  );
}
