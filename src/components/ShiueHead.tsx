import {
  InlineScript,
  InlineStyle,
  type ThemeRenderContext,
  type ThemeSiteViewModel,
} from "@openrin/theme-sdk";
import { HEAD_THEME_SCRIPT } from "./ShiueThemeScript.ts";

type SiteFaviconVariants = {
  sm?: string;
  md?: string;
  apple?: string;
};

type ShiueSiteViewModel = ThemeSiteViewModel & {
  siteFaviconVariants?: SiteFaviconVariants;
};

function inferFaviconMimeType(href: string): string | undefined {
  const clean = href.split(/[?#]/, 1)[0]?.toLowerCase() ?? "";
  if (clean.endsWith(".webp")) return "image/webp";
  if (clean.endsWith(".png")) return "image/png";
  if (clean.endsWith(".svg")) return "image/svg+xml";
  if (clean.endsWith(".ico")) return "image/x-icon";
  if (clean.endsWith(".jpg") || clean.endsWith(".jpeg")) return "image/jpeg";
  if (clean.endsWith(".avif")) return "image/avif";
  return undefined;
}

const DEFAULT_ACCENT_COLOR = "#d61c59";
const SAFE_HEX_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const SAFE_COLOR_FN_RE = /^(?:rgb|hsl)a?\(\s*[0-9.%\s,/]+\)$/i;

function sanitizeAccentColor(raw: unknown): string {
  if (typeof raw !== "string") return DEFAULT_ACCENT_COLOR;
  const trimmed = raw.trim();
  if (SAFE_HEX_COLOR_RE.test(trimmed) || SAFE_COLOR_FN_RE.test(trimmed)) {
    return trimmed;
  }
  return DEFAULT_ACCENT_COLOR;
}

function sanitizeMaxColumns(raw: unknown): string {
  const parsed =
    typeof raw === "number"
      ? Math.trunc(raw)
      : typeof raw === "string" && /^\s*[0-9]+\s*$/.test(raw)
        ? Number.parseInt(raw.trim(), 10)
        : Number.NaN;
  if (!Number.isFinite(parsed)) return "4";
  return String(Math.min(4, Math.max(2, parsed)));
}

function isSvgHref(href: string): boolean {
  const clean = href.split(/[?#]/, 1)[0]?.toLowerCase() ?? "";
  return clean.endsWith(".svg");
}

interface Props {
  site: ThemeSiteViewModel;
  render: ThemeRenderContext;
  title?: string;
  description?: string;
  ogImage?: string;
  ogType: "website" | "article";
  hasMath: boolean;
  canonicalPath?: string;
  rssHref: string;
}

export function ShiueHead({
  site,
  render,
  title,
  description,
  ogImage,
  ogType,
  hasMath,
  canonicalPath,
  rssHref,
}: Props) {
  const pageTitle = title ? `${title} · ${site.siteName}` : site.siteName;
  const pageDesc = description || site.siteDescription;
  const accentColor = sanitizeAccentColor(site.themeSettings.accentColor);
  const maxColumns = sanitizeMaxColumns(site.themeSettings.maxColumns);

  const faviconHref = site.siteFavicon?.trim() || "/favicon.png";
  const isSvgFavicon = isSvgHref(faviconHref);
  const faviconVariants = (site as ShiueSiteViewModel).siteFaviconVariants;
  const smFavicon = faviconVariants?.sm?.trim() || "";
  const mdFavicon = faviconVariants?.md?.trim() || "";
  const appleFavicon = faviconVariants?.apple?.trim() || "";
  const hasFaviconVariants = !isSvgFavicon && Boolean(smFavicon || mdFavicon || appleFavicon);
  const canonicalUrl = `${render.origin}${canonicalPath ?? render.pathname}`;
  const resolvedOgImage = ogImage
    ? ogImage.startsWith("http://") || ogImage.startsWith("https://")
      ? ogImage
      : `${render.origin}${ogImage.startsWith("/") ? ogImage : `/${ogImage}`}`
    : site.siteAvatar || "";

  const inlineTokenVars = [
    accentColor.toLowerCase() !== DEFAULT_ACCENT_COLOR
      ? `--shiue-accent-text: ${accentColor};`
      : "",
    maxColumns !== "4" ? `--shiue-columns-max: ${maxColumns};` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      {hasFaviconVariants ? (
        <>
          {smFavicon ? (
            <link
              rel="icon"
              href={smFavicon}
              sizes="32x32"
              type={inferFaviconMimeType(smFavicon)}
            />
          ) : null}
          {mdFavicon ? (
            <link
              rel="icon"
              href={mdFavicon}
              sizes="64x64"
              type={inferFaviconMimeType(mdFavicon)}
            />
          ) : null}
          {!smFavicon && !mdFavicon ? (
            <link rel="icon" href={faviconHref} type={inferFaviconMimeType(faviconHref)} />
          ) : null}
          <link rel="apple-touch-icon" href={appleFavicon || faviconHref} sizes="180x180" />
        </>
      ) : (
        <link rel="icon" href={faviconHref} type={inferFaviconMimeType(faviconHref)} />
      )}
      <title>{pageTitle}</title>
      <meta name="description" content={pageDesc} />
      <link rel="canonical" href={canonicalUrl} />
      <meta property="og:site_name" content={site.siteName} />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={pageDesc} />
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={canonicalUrl} />
      {resolvedOgImage ? <meta property="og:image" content={resolvedOgImage} /> : null}
      <meta name="twitter:card" content={resolvedOgImage ? "summary_large_image" : "summary"} />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={pageDesc} />
      {resolvedOgImage ? <meta name="twitter:image" content={resolvedOgImage} /> : null}
      <link rel="alternate" type="application/rss+xml" title={site.siteName} href={rssHref} />
      {site.localeLinks.map((link) => (
        <link rel="alternate" hreflang={link.locale} href={`${render.origin}${link.href}`} />
      ))}
      {hasMath ? (
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/katex@0.16.25/dist/katex.min.css"
          crossorigin="anonymous"
        />
      ) : null}
      {render.headAssets}
      <InlineScript code={HEAD_THEME_SCRIPT} />
      {inlineTokenVars ? <InlineStyle css={`html.theme-shiue { ${inlineTokenVars} }`} /> : null}
      {render.headExtra}
    </head>
  );
}
