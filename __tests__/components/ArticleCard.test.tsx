/**
 * @jest-environment jsdom
 */
import { render, screen } from "@testing-library/react";
import ArticleCard from "@/app/_components/ArticleCard";
import type { Article } from "@/app/generated/prisma/browser";

function renderCard(overrides: Partial<Article>) {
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
  render(
    <ArticleCard
      article={article}
      onToggleRead={() => {}}
      onToggleFavorite={() => {}}
    />
  );
}

const description = () => screen.queryByTestId("article-description");

describe("ArticleCard の説明文表示", () => {
  test("GitHub Trending で bodyText があれば説明文を文字として表示する", () => {
    renderCard({ bodyText: "便利なツール <b>" });

    // タグとして解釈されず、そのまま文字になる
    expect(description()?.textContent).toBe("便利なツール <b>");
    expect(description()?.querySelector("b")).toBeNull();
  });

  test("GitHub Trending でも bodyText が null なら表示しない", () => {
    renderCard({ bodyText: null });

    expect(description()).toBeNull();
  });

  test("CISA KEV は概要を表示し、バッジを出す", () => {
    renderCard({ sourceType: "CISA_KEV", bodyText: "summary" });

    expect(description()?.textContent).toBe("summary");
    expect(screen.getByText("CISA KEV")).toBeTruthy();
  });

  test("Qiita は bodyText（全文）があっても表示しない", () => {
    renderCard({ sourceType: "QIITA", bodyText: "全文の本文" });

    expect(description()).toBeNull();
    expect(screen.queryByText("全文の本文")).toBeNull();
  });
});

test("ウォッチリストの該当名を表示し、該当がなければ出さない", () => {
  renderCard({ sourceType: "JPCERT", watchTerms: ["PHP", "AWS"] });
  expect(screen.getByTestId("watch-terms").textContent).toBe("対象: PHP・AWS");
});

test("該当がない記事には出さない", () => {
  renderCard({ sourceType: "JPCERT", watchTerms: [] });
  expect(screen.queryByTestId("watch-terms")).toBeNull();
});

describe("評価値", () => {
  const score = () => screen.queryByTestId("source-score")?.textContent;

  test.each([
    ["LIKES", 42, "いいね 42"],
    ["STOCKS", 12, "ストック 12"],
    ["POINTS", 75, "75 points"],
    ["STARS_TODAY", 1564, "★ +1,564/日"],
  ] as const)("%s は単位に応じて表示する", (scoreUnit, sourceScore, text) => {
    // 分野には複数の情報源が混ざるので、sourceType ではなく単位で決まる
    renderCard({ sourceType: "AI_LLM", scoreUnit, sourceScore });

    expect(score()).toBe(text);
  });

  test("0 なら表示しない", () => {
    renderCard({ scoreUnit: "STOCKS", sourceScore: 0 });
    expect(score()).toBeUndefined();
  });

  test("値がなければ表示しない", () => {
    renderCard({ scoreUnit: null, sourceScore: null });
    expect(score()).toBeUndefined();
  });
});
