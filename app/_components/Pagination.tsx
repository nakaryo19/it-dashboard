"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

interface Props {
  page: number;
  totalPages: number;
  total: number;
}

const LINK_CLASS =
  "rounded-full px-4 py-2 text-sm font-medium transition-colors bg-zinc-100 text-zinc-600 hover:bg-zinc-200";

export default function Pagination({ page, totalPages, total }: Props) {
  const searchParams = useSearchParams();
  if (totalPages <= 1) return null;

  const href = (next: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === 1) {
      params.delete("page");
    } else {
      params.set("page", String(next));
    }
    return params.toString() ? `/?${params.toString()}` : "/";
  };

  const link = (next: number, label: string, testId: string) => (
    <Link
      href={href(next)}
      data-testid={testId}
      className={LINK_CLASS}
      // Link はスクロール位置を保つので、一覧の末尾に残らないように先頭へ戻す
      onClick={() => window.scrollTo(0, 0)}
    >
      {label}
    </Link>
  );

  return (
    <nav
      aria-label="ページ送り"
      className="mt-8 flex items-center justify-center gap-4"
    >
      {page > 1 && link(page - 1, "前へ", "page-prev")}
      <span data-testid="page-status" className="text-sm text-zinc-500">
        {page} / {totalPages} ページ（全 {total} 件）
      </span>
      {page < totalPages && link(page + 1, "次へ", "page-next")}
    </nav>
  );
}
