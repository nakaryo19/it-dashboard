import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ArticleCard from "@/app/_components/ArticleCard";
import type { Article } from "@/app/generated/prisma/browser";

function render(overrides: Partial<Article>): string {
  const article = {
    id: "1",
    sourceType: "GITHUB_TRENDING",
    title: "owner/repo",
    url: "https://github.com/owner/repo",
    publishedAt: null,
    tags: [],
    isRead: false,
    isFavorite: false,
    bodyText: null,
    ...overrides,
  } as Article;
  return renderToStaticMarkup(
    createElement(ArticleCard, {
      article,
      onToggleRead: () => {},
      onToggleFavorite: () => {},
    })
  );
}

describe("ArticleCard の説明文表示", () => {
  test("GitHub Trending で bodyText があれば説明文を表示する", () => {
    const html = render({ bodyText: "便利なツール <b>" });

    expect(html).toContain('data-testid="article-description"');
    // React によりエスケープされる
    expect(html).toContain("便利なツール &lt;b&gt;");
  });

  test("GitHub Trending でも bodyText が null なら表示しない", () => {
    expect(render({ bodyText: null })).not.toContain("article-description");
  });

  test("CISA KEV は概要を表示し、バッジを出す", () => {
    const html = render({ sourceType: "CISA_KEV", bodyText: "summary" });

    expect(html).toContain("article-description");
    expect(html).toContain("CISA KEV");
  });

  test("Qiita は bodyText（全文）があっても表示しない", () => {
    const html = render({ sourceType: "QIITA", bodyText: "全文の本文" });

    expect(html).not.toContain("article-description");
    expect(html).not.toContain("全文の本文");
  });
});
