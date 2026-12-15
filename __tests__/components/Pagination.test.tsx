/**
 * @jest-environment jsdom
 */
import { render, screen, cleanup } from "@testing-library/react";
import Pagination from "@/app/_components/Pagination";

let query = "";
jest.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(query),
}));

afterEach(cleanup);

const href = (testId: string) =>
  screen.queryByTestId(testId)?.getAttribute("href") ?? null;

test("絞り込みを保ったまま前後のページへのリンクを出す", () => {
  query = "genre=ai&page=2";
  render(<Pagination page={2} totalPages={3} total={120} />);

  expect(href("page-next")).toBe("/?genre=ai&page=3");
  // 1ページ目には page を付けない
  expect(href("page-prev")).toBe("/?genre=ai");
  expect(screen.getByTestId("page-status").textContent).toBe(
    "2 / 3 ページ（全 120 件）"
  );
});

test("最初のページに「前へ」はない", () => {
  query = "";
  render(<Pagination page={1} totalPages={2} total={51} />);

  expect(href("page-prev")).toBeNull();
  expect(href("page-next")).toBe("/?page=2");
});

test("1ページだけなら何も出さない", () => {
  query = "";
  const { container } = render(
    <Pagination page={1} totalPages={1} total={50} />
  );

  expect(container.innerHTML).toBe("");
});
