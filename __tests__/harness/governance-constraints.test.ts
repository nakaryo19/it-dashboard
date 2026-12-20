import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const SCRIPT = join(__dirname, "../../scripts/check-constraints.mjs");
const REPO_ROOT = join(__dirname, "../..");
const SHA = "a".repeat(40);

const OBSERVATIONS = [
  "機能正確性",
  "セキュリティ",
  "パフォーマンス",
  "可読性・保守性",
  "依存関係",
  "データ構造",
  "ハードコーディング",
  "LLM の組込み",
  "運用性",
];

const DENY = [
  "Read(~/.ssh/**)",
  "Read(~/.aws/**)",
  "Read(~/.config/gh/**)",
  "Read(~/.npmrc)",
];

const SANDBOX_DENY = ["~/.ssh", "~/.aws", "~/.gnupg"];

const settings = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({
    permissions: { deny: DENY, disableBypassPermissionsMode: "disable" },
    sandbox: { enabled: true, filesystem: { denyRead: SANDBOX_DENY } },
    ...overrides,
  });

function run(root: string) {
  const result = spawnSync("node", [SCRIPT, root], { encoding: "utf8" });
  return { status: result.status, stderr: result.stderr };
}

function check(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), "governance-"));
  try {
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), content);
    }
    return run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const workflow = (uses: string) => `jobs:\n  a:\n    steps:\n      - uses: ${uses}\n`;

describe("check-constraints: ガバナンス検査", () => {
  describe("外部アクションの SHA 固定", () => {
    it("40桁の SHA 指定は成功する", () => {
      const result = check({
        ".github/workflows/ci.yml": workflow(`actions/checkout@${SHA} # v7`),
      });
      expect(result.status).toBe(0);
    });

    it("タグ指定を検出する", () => {
      const result = check({ ".github/workflows/ci.yml": workflow("actions/checkout@v7") });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("actions/checkout@v7");
    });

    it("ローカルアクションは対象外", () => {
      const result = check({ ".github/workflows/ci.yml": workflow("./.github/actions/x") });
      expect(result.status).toBe(0);
    });
  });

  describe("AI 指示ファイル", () => {
    it("AGENTS.md が 200 行以上なら失敗する", () => {
      const result = check({ "AGENTS.md": "x\n".repeat(200) + "同じ修正方針で2回失敗したら止まる\n" });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("AGENTS.md");
    });

    it("AGENTS.md が 199 行なら成功する", () => {
      expect(check({ "AGENTS.md": "x\n".repeat(197) + "同じ修正方針で2回失敗したら止まる\n" }).status).toBe(0);
    });

    it("停止ルールが書かれていなければ失敗する", () => {
      const result = check({ "AGENTS.md": "# 指示\n" });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("停止ルール");
    });

    it("停止ルールが書かれていれば成功する", () => {
      expect(check({ "AGENTS.md": "## 作業の止め方\n同じ修正方針で2回失敗したら止まる\n" }).status).toBe(0);
    });

    it("CLAUDE.md が @AGENTS.md 以外を書いていたら失敗する", () => {
      const result = check({ "CLAUDE.md": "@AGENTS.md\n\n別の指示\n" });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("CLAUDE.md");
    });

    it("CLAUDE.md が @AGENTS.md だけなら成功する", () => {
      expect(check({ "CLAUDE.md": "@AGENTS.md\n" }).status).toBe(0);
    });
  });

  describe("権限設定の deny", () => {
    it("認証情報の deny が欠けていたら失敗する", () => {
      const result = check({
        ".claude/settings.json": settings({
          permissions: { deny: [DENY[0]], disableBypassPermissionsMode: "disable" },
        }),
      });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("~/.aws");
    });

    it("必須パターンが揃っていれば成功する", () => {
      expect(check({ ".claude/settings.json": settings() }).status).toBe(0);
    });

    it("サンドボックスが無効なら失敗する", () => {
      const result = check({
        ".claude/settings.json": settings({
          sandbox: { enabled: false, filesystem: { denyRead: SANDBOX_DENY } },
        }),
      });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("sandbox.enabled");
    });

    it("サンドボックスの denyRead が欠けていたら失敗する", () => {
      const result = check({
        ".claude/settings.json": settings({
          sandbox: { enabled: true, filesystem: { denyRead: ["~/.ssh"] } },
        }),
      });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("~/.aws");
    });

    it("確認を省略するモードを無効化していなければ失敗する", () => {
      const result = check({
        ".claude/settings.json": settings({ permissions: { deny: DENY } }),
      });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("disableBypassPermissionsMode");
    });
  });

  describe("PR テンプレート", () => {
    it("9 観点が揃っていれば成功する", () => {
      const body = OBSERVATIONS.map((o) => `- [ ] ${o}`).join("\n");
      expect(check({ ".github/pull_request_template.md": body }).status).toBe(0);
    });

    it("観点が欠けていたら失敗する", () => {
      const body = OBSERVATIONS.slice(1)
        .map((o) => `- [ ] ${o}`)
        .join("\n");
      const result = check({ ".github/pull_request_template.md": body });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("機能正確性");
    });
  });

  describe("監査ログの除外", () => {
    it(".gitignore があるのに .claude/logs/ がなければ失敗する", () => {
      const result = check({ ".gitignore": "node_modules\n" });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(".claude/logs/");
    });

    it(".claude/logs/ があれば成功する", () => {
      expect(check({ ".gitignore": "node_modules\n.claude/logs/\n" }).status).toBe(0);
    });
  });

  it("このリポジトリ自身が全ての検査を満たす", () => {
    for (const path of [
      ".github/pull_request_template.md",
      ".github/dependabot.yml",
      ".github/workflows/codeql.yml",
      ".claude/hooks/audit-bash.sh",
      "docs/ai-usage.md",
      "docs/guidebook-mapping.md",
    ]) {
      expect({ path, exists: existsSync(join(REPO_ROOT, path)) }).toEqual({ path, exists: true });
    }
    const result = run(REPO_ROOT);
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
  });
});
