import { buildPaginationHref } from "@openrin/theme-sdk";

export type PaginationItem = number | "ellipsis";

export function buildPaginationItems(currentPage: number, totalPages: number): PaginationItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  const page = Math.min(totalPages, Math.max(1, currentPage));
  const start = Math.min(
    page >= totalPages - 2 ? totalPages - 2 : totalPages,
    Math.max(2, page - 1),
  );
  const end = Math.max(page <= 3 ? 3 : 0, Math.min(totalPages - 1, page + 1));
  const items: PaginationItem[] = [1];

  if (start === 3) {
    items.push(2);
  } else if (start > 3) {
    items.push("ellipsis");
  }
  for (let p = start; p <= end; p++) {
    items.push(p);
  }
  if (end === totalPages - 2) {
    items.push(totalPages - 1);
  } else if (end < totalPages - 2) {
    items.push("ellipsis");
  }
  items.push(totalPages);
  return items;
}

interface Props {
  page: number;
  totalPages: number;
  prevLabel: string;
  nextLabel: string;
  hrefTarget: Parameters<typeof buildPaginationHref>[1];
}

export function ShiuePagination({ page, totalPages, prevLabel, nextLabel, hrefTarget }: Props) {
  if (totalPages <= 1) return null;
  const items = buildPaginationItems(page, totalPages);

  return (
    <nav class="shiue-pagination" aria-label="Pagination">
      {page > 1 ? (
        <a
          class="shiue-pagination-step"
          href={buildPaginationHref(page - 1, hrefTarget)}
          rel="prev"
        >
          ← {prevLabel}
        </a>
      ) : (
        <span class="shiue-pagination-step" aria-disabled="true">
          ← {prevLabel}
        </span>
      )}

      <ol class="shiue-page-numbers">
        {items.map((item) => (
          <li>
            {item === "ellipsis" ? (
              <span class="shiue-page-ellipsis" aria-hidden="true">
                …
              </span>
            ) : item === page ? (
              <span class="shiue-page-number" aria-current="page">
                {item}
              </span>
            ) : (
              <a class="shiue-page-number" href={buildPaginationHref(item, hrefTarget)}>
                {item}
              </a>
            )}
          </li>
        ))}
      </ol>

      {page < totalPages ? (
        <a
          class="shiue-pagination-step"
          href={buildPaginationHref(page + 1, hrefTarget)}
          rel="next"
        >
          {nextLabel} →
        </a>
      ) : (
        <span class="shiue-pagination-step" aria-disabled="true">
          {nextLabel} →
        </span>
      )}
    </nav>
  );
}
