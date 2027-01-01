"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { GENRES, toGenre, DEFAULT_GENRE, type Genre } from "@/lib/genres";

const STATUSES = [
  { value: "", label: "すべて" },
  { value: "unread", label: "未読" },
  { value: "read", label: "既読" },
  { value: "favorite", label: "お気に入り" },
];

export default function FilterBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const source = searchParams.get("source") ?? "";
  const status = searchParams.get("status") ?? "";

  const showAllKev = searchParams.get("kev") === "all";
  const genre = toGenre(searchParams.get("genre"));
  const sources = [{ value: "", label: "すべて" }, ...GENRES[genre].sources];

  const switchGenre = (next: Genre) => {
    const params = new URLSearchParams(searchParams.toString());
    // ソースはジャンルごとに異なるので解除する。状態と検索語は保つ。
    params.delete("source");
    params.delete("page");
    params.delete("kev");
    if (next === DEFAULT_GENRE) {
      params.delete("genre");
    } else {
      params.set("genre", next);
    }
    router.push(`?${params.toString()}`);
  };

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      // 絞り込みを変えたら1ページ目に戻る
      params.delete("page");
      router.push(`?${params.toString()}`);
    },
    [router, searchParams]
  );

  return (
    <div className="flex flex-wrap gap-4">
      <div className="flex w-full items-center gap-2">
        <span className="text-xs font-medium text-zinc-500">ジャンル</span>
        <div className="flex gap-1">
          {(Object.keys(GENRES) as Genre[]).map((key) => (
            <button
              key={key}
              onClick={() => switchGenre(key)}
              data-testid={`genre-filter-${key}`}
              aria-pressed={genre === key}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                genre === key
                  ? "bg-blue-600 text-white"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
              }`}
            >
              {GENRES[key].label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-zinc-500">
          {GENRES[genre].filterLabel}
        </span>
        <div className="flex gap-1">
          {sources.map((s) => (
            <button
              key={s.value}
              onClick={() => update("source", s.value)}
              data-testid={`source-filter-${s.value}`}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                source === s.value
                  ? "bg-blue-600 text-white"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-zinc-500">状態</span>
        <div className="flex gap-1">
          {STATUSES.map((s) => (
            <button
              key={s.value}
              onClick={() => update("status", s.value)}
              data-testid={`status-filter-${s.value}`}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                status === s.value
                  ? "bg-blue-600 text-white"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      {genre === "vuln" && (
        <button
          onClick={() => update("kev", showAllKev ? "" : "all")}
          data-testid="kev-toggle"
          aria-pressed={showAllKev}
          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            showAllKev
              ? "bg-blue-600 text-white"
              : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
          }`}
        >
          KEV をすべて表示
        </button>
      )}
    </div>
  );
}
