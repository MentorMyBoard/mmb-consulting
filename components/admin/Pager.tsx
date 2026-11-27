import Link from 'next/link';

export const ADMIN_PAGE_SIZE = 50;

/** Page number from a `?page=` value — 1 when missing or invalid. */
export function parsePage(value: string | undefined): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

/** "Showing 51–100 of 230" plus Newer / Older links for admin tables. */
export function Pager({ basePath, page, total }: { basePath: string; page: number; total: number }) {
  const pages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));
  if (total === 0) return null;

  const from = (page - 1) * ADMIN_PAGE_SIZE + 1;
  const to = Math.min(page * ADMIN_PAGE_SIZE, total);
  const href = (p: number) => (p === 1 ? basePath : `${basePath}?page=${p}`);

  return (
    <nav aria-label="Pages" className="my-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
      <span>
        Showing {from.toLocaleString()}–{to.toLocaleString()} of {total.toLocaleString()} · newest first
      </span>
      {pages > 1 && (
        <span className="flex items-center gap-4">
          {page > 1 ? (
            <Link href={href(page - 1)} className="text-blue-600 hover:underline">
              ← Newer
            </Link>
          ) : (
            <span className="text-slate-400">← Newer</span>
          )}
          <span>
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link href={href(page + 1)} className="text-blue-600 hover:underline">
              Older →
            </Link>
          ) : (
            <span className="text-slate-400">Older →</span>
          )}
        </span>
      )}
    </nav>
  );
}
