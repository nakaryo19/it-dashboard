/**
 * @jest-environment jsdom
 */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FilterBar from "@/app/_components/FilterBar";

const push = jest.fn();
let search = "";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams(search),
}));

function renderAt(query: string) {
  search = query;
  render(<FilterBar />);
}

/** 直近の遷移先のクエリ。 */
const pushed = () =>
  Object.fromEntries(new URLSearchParams(push.mock.lastCall?.[0]));

const sourceLabels = () =>
  screen.queryAllByTestId(/^source-filter-/).map((b) => b.textContent);

beforeEach(() => {
  push.mockClear();
});

describe("FilterBar のジャンル切替", () => {
  test("脆弱性に切り替えると source を解除し status と q を保つ", async () => {
    renderAt("source=ZENN&status=unread&q=rust");

    await userEvent.click(screen.getByTestId("genre-filter-vuln"));

    expect(pushed()).toEqual({ genre: "vuln", status: "unread", q: "rust" });
  });

  test("一般に戻すと genre パラメータを消す", async () => {
    renderAt("genre=vuln&source=IPA&status=favorite");

    await userEvent.click(screen.getByTestId("genre-filter-general"));

    expect(pushed()).toEqual({ status: "favorite" });
  });

  test("ソースの選択肢はジャンルに合わせる", () => {
    renderAt("genre=vuln");

    expect(sourceLabels()).toEqual(["すべて", "JPCERT/CC", "IPA", "CISA KEV"]);
  });

  test("絞り込みを変えると1ページ目に戻る", async () => {
    renderAt("genre=ai&page=3");

    await userEvent.click(screen.getByTestId("status-filter-unread"));

    expect(pushed()).toEqual({ genre: "ai", status: "unread" });
  });

  test("AI・API連携では分野で絞り込む", async () => {
    renderAt("genre=ai");

    expect(sourceLabels()).toEqual([
      "すべて",
      "AI Gateway・API",
      "MCP・LLM",
      "開発ツール",
    ]);
    expect(screen.getByText("分野")).toBeTruthy();
    await userEvent.click(screen.getByTestId("source-filter-AI_LLM"));
    expect(pushed()).toEqual({ genre: "ai", source: "AI_LLM" });
  });

  test("ソースを選んでもジャンルを保つ", async () => {
    renderAt("genre=vuln");

    await userEvent.click(screen.getByTestId("source-filter-IPA"));

    expect(pushed()).toEqual({ genre: "vuln", source: "IPA" });
  });
});

describe("FilterBar の KEV 切替", () => {
  test("脆弱性ジャンルだけに表示する", () => {
    renderAt("genre=ai");

    expect(screen.queryByTestId("kev-toggle")).toBeNull();
  });

  test("押すと kev=all にして1ページ目に戻り、もう一度で解除する", async () => {
    renderAt("genre=vuln&page=2");
    await userEvent.click(screen.getByTestId("kev-toggle"));
    expect(pushed()).toEqual({ genre: "vuln", kev: "all" });

    cleanup();
    renderAt("genre=vuln&kev=all");
    await userEvent.click(screen.getByTestId("kev-toggle"));
    expect(pushed()).toEqual({ genre: "vuln" });
  });
});
