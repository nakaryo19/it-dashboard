"use client";

import type { Article } from "@/app/generated/prisma/browser";
import type { ScoreUnit } from "@/lib/scrapers/types";
import { hasDescription } from "@/lib/article-view";

const SOURCE_BADGE: Record<string, { label: string; className: string }> = {
  ZENN: { label: "Zenn", className: "bg-blue-100 text-blue-700" },
  QIITA: { label: "Qiita", className: "bg-green-100 text-green-700" },
  GITHUB_TRENDING: { label: "GitHub", className: "bg-zinc-200 text-zinc-700" },
  HACKER_NEWS: { label: "HN", className: "bg-orange-100 text-orange-700" },
  JPCERT: { label: "JPCERT/CC", className: "bg-red-100 text-red-700" },
  IPA: { label: "IPA", className: "bg-purple-100 text-purple-700" },
  CISA_KEV: { label: "CISA KEV", className: "bg-amber-100 text-amber-800" },
  AI_GATEWAY: { label: "AI Gateway・API", className: "bg-teal-100 text-teal-800" },
  AI_LLM: { label: "MCP・LLM", className: "bg-indigo-100 text-indigo-700" },
  AI_DEVTOOLS: { label: "開発ツール", className: "bg-pink-100 text-pink-700" },
};

const SCORE_LABEL: Record<
  ScoreUnit,
  { format: (count: string) => string; title: string }
> = {
  LIKES: { format: (n) => `いいね ${n}`, title: "Zenn のいいね数" },
  STOCKS: { format: (n) => `ストック ${n}`, title: "Qiita のストック数" },
  POINTS: { format: (n) => `${n} points`, title: "Hacker News のポイント" },
  // Trending から外れた後も残るので、「今日」とは書かない
  STARS_TODAY: {
    format: (n) => `★ +${n}/日`,
    title: "Trending で最後に確認した日のスター増加数",
  },
};

interface Props {
  article: Article;
  onToggleRead: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  /** 閲覧者向け。状態は表示するが、切り替えの操作は提供しない。 */
  readOnly?: boolean;
}

export default function ArticleCard({
  article,
  onToggleRead,
  onToggleFavorite,
  readOnly = false,
}: Props) {
  const badge = SOURCE_BADGE[article.sourceType] ?? {
    label: article.sourceType,
    className: "bg-zinc-100 text-zinc-600",
  };

  const score = article.scoreUnit ? SCORE_LABEL[article.scoreUnit] : null;

  const handleTitleClick = () => {
    if (!readOnly && !article.isRead) {
      onToggleRead(article.id);
    }
  };

  const publishedDate = article.publishedAt
    ? new Date(article.publishedAt).toLocaleDateString("ja-JP", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      })
    : null;

  return (
    <div
      data-testid="article-card"
      className={`flex flex-col gap-2 rounded-xl border p-4 transition-colors ${
        article.isRead
          ? "border-zinc-100 bg-zinc-50"
          : "border-zinc-200 bg-white"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${badge.className}`}
          >
            {badge.label}
          </span>
          {Boolean(article.watchTerms?.length) && (
            <span
              data-testid="watch-terms"
              className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-semibold text-white"
            >
              対象: {article.watchTerms.join("・")}
            </span>
          )}
          {publishedDate && (
            <span className="text-xs text-zinc-400">{publishedDate}</span>
          )}
          {score && Boolean(article.sourceScore) && (
            <span
              data-testid="source-score"
              title={score.title}
              className="text-xs text-zinc-500"
            >
              {score.format(article.sourceScore!.toLocaleString("ja-JP"))}
            </span>
          )}
        </div>
        {readOnly ? (
          <div className="flex shrink-0 items-center gap-1">
            <span
              data-testid="favorite-state"
              className="p-1 text-lg leading-none"
            >
              {article.isFavorite ? "★" : "☆"}
            </span>
            <span
              data-testid="read-state"
              className={`rounded px-2 py-0.5 text-xs font-medium ${
                article.isRead
                  ? "bg-zinc-200 text-zinc-500"
                  : "bg-blue-50 text-blue-600"
              }`}
            >
              {article.isRead ? "既読" : "未読"}
            </span>
          </div>
        ) : (
          <div className="flex shrink-0 gap-1">
            <button
              onClick={() => onToggleFavorite(article.id)}
              title={article.isFavorite ? "お気に入り解除" : "お気に入り登録"}
              className="rounded p-1 text-lg leading-none transition-colors hover:bg-zinc-100"
            >
              {article.isFavorite ? "★" : "☆"}
            </button>
            <button
              onClick={() => onToggleRead(article.id)}
              title={article.isRead ? "未読に戻す" : "既読にする"}
              data-testid="read-toggle"
              className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                article.isRead
                  ? "bg-zinc-200 text-zinc-500 hover:bg-zinc-300"
                  : "bg-blue-50 text-blue-600 hover:bg-blue-100"
              }`}
            >
              {article.isRead ? "既読" : "未読"}
            </button>
          </div>
        )}
      </div>
      <a
        href={article.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleTitleClick}
        data-testid="article-title"
        className={`text-sm font-medium leading-snug hover:underline ${
          article.isRead ? "text-zinc-400" : "text-zinc-900"
        }`}
      >
        {article.title}
      </a>
      {hasDescription(article.sourceType) && article.bodyText && (
        <p
          data-testid="article-description"
          className="line-clamp-2 text-xs leading-relaxed text-zinc-500"
        >
          {article.bodyText}
        </p>
      )}
      {article.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {article.tags.slice(0, 5).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-500"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
