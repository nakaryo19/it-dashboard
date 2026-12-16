/**
 * @jest-environment jsdom
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ArticleList from "@/app/_components/ArticleList";
import type { Article } from "@/app/generated/prisma/browser";

const ARTICLE = {
  id: "a1",
  sourceType: "ZENN",
  title: "テスト記事",
  url: "https://zenn.dev/test",
  publishedAt: null,
  tags: [],
  isRead: false,
  isFavorite: false,
  bodyText: null,
} as unknown as Article;

/** jsdom には Response がないので、コンポーネントが使う項目だけを返す。 */
function response(ok: boolean, body: unknown = {}) {
  return { ok, json: async () => body } as Response;
}

/** 応答のタイミングをテスト側で決め、楽観的更新の途中を確認できるようにする。 */
function mockPendingFetch() {
  let resolve!: (res: Response) => void;
  const fetchMock = jest.fn(
    () => new Promise<Response>((r) => (resolve = r))
  );
  global.fetch = fetchMock as typeof fetch;
  return { fetchMock, respond: (res: Response) => resolve(res) };
}

const readButton = () => screen.getByTestId("read-toggle");
const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
});

describe("ArticleList（閲覧者）", () => {
  test("状態は表示するが、切替の操作はなく、タイトルのクリックでも API を呼ばない", async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock as typeof fetch;
    render(
      <ArticleList
        initialArticles={[{ ...ARTICLE, isFavorite: true } as Article]}
        readOnly
      />
    );

    expect(screen.getByTestId("favorite-state").textContent).toBe("★");
    expect(screen.getByTestId("read-state").textContent).toBe("未読");
    expect(screen.queryByTestId("read-toggle")).toBeNull();
    expect(screen.queryAllByRole("button")).toHaveLength(0);

    await userEvent.click(screen.getByTestId("article-title"));

    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe.each([
  {
    name: "既読",
    path: "/api/articles/a1/read",
    button: readButton,
    state: () => readButton().textContent,
    before: "未読",
    after: "既読",
    updated: { ...ARTICLE, isRead: true },
  },
  {
    name: "お気に入り",
    path: "/api/articles/a1/favorite",
    button: () => screen.getByTitle(/^お気に入り(登録|解除)$/),
    state: () => screen.getByTitle(/^お気に入り(登録|解除)$/).textContent,
    before: "☆",
    after: "★",
    updated: { ...ARTICLE, isFavorite: true },
  },
])("ArticleList の$name切替", ({ path, button, state, before, after, updated }) => {
  test("応答前に表示を切り替え、成功したらそのまま保つ", async () => {
    const { fetchMock, respond } = mockPendingFetch();
    render(<ArticleList initialArticles={[ARTICLE]} />);

    await userEvent.click(button());

    expect(state()).toBe(after);
    expect(fetchMock).toHaveBeenCalledWith(path, { method: "PATCH" });

    respond(response(true, updated));
    await waitFor(() => expect(state()).toBe(after));
  });

  test("API が失敗したら元に戻す", async () => {
    const { respond } = mockPendingFetch();
    render(<ArticleList initialArticles={[ARTICLE]} />);

    await userEvent.click(button());
    expect(state()).toBe(after);

    respond(response(false));
    await waitFor(() => expect(state()).toBe(before));
  });
});
