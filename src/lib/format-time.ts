const DEFAULT_LOCALE_TIMEZONES: Record<string, string> = {
  "zh-CN": "Asia/Shanghai",
  "zh-TW": "Asia/Taipei",
  ja: "Asia/Tokyo",
  en: "UTC",
};
const MAX_FORMATTERS = 32;
const formatterCache = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timeZone: string): Intl.DateTimeFormat {
  const cached = formatterCache.get(timeZone);
  if (cached) return cached;
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  if (formatterCache.size >= MAX_FORMATTERS) {
    const oldest = formatterCache.keys().next().value;
    if (oldest !== undefined) formatterCache.delete(oldest);
  }
  formatterCache.set(timeZone, fmt);
  return fmt;
}

export function resolveSiteTimeZone(site: { locale: string }): string {
  const raw = (site as { timezone?: string }).timezone;
  const tz = typeof raw === "string" ? raw.trim() : "";
  if (tz && tz.length <= 64) {
    try {
      getFormatter(tz);
      return tz;
    } catch {
      /* fallback below */
    }
  }
  return DEFAULT_LOCALE_TIMEZONES[site.locale] ?? "UTC";
}

function getParts(iso: string, timeZone: string): Record<string, string> | null {
  const s = iso.trim();
  const norm = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(s)
    ? `${s.replace(" ", "T")}Z`
    : s;
  const date = new Date(norm);
  if (Number.isNaN(date.getTime())) return null;
  let fmt: Intl.DateTimeFormat;
  try {
    fmt = getFormatter(timeZone);
  } catch {
    fmt = getFormatter("UTC");
  }
  const map: Record<string, string> = {};
  for (const part of fmt.formatToParts(date)) map[part.type] = part.value;
  if (map.hour === "24") map.hour = "00";
  return map;
}

export function formatDateTimeInTz(iso: string, timeZone: string): string {
  const p = getParts(iso, timeZone);
  return p
    ? `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`
    : iso.slice(0, 16).replace("T", " ");
}

export function formatDateInTz(iso: string, timeZone: string): string {
  const p = getParts(iso, timeZone);
  return p ? `${p.year}-${p.month}-${p.day}` : iso.slice(0, 10);
}
