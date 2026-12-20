#!/usr/bin/env node
/**
 * AGENTS.md の制約のうち、機械的に判定できるものを検査する。
 * Claude Code の hook と CI の両方から実行する。
 *
 * 使い方: node scripts/check-constraints.mjs [リポジトリのルート]
 *
 * 限界: infra/ に直接書かれた resource だけを見る。外部 module の中身は
 * 検査できないため、terraform plan の確認は省略しないこと。
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.argv[2] ?? process.cwd();
const errors = [];

const FORBIDDEN_RESOURCES = [
  [/^aws_nat_gateway$/, "NAT Gateway は作らない（月約4,500円）"],
  [/^aws_(api_gateway|apigatewayv2)_/, "API Gateway は使わない（Lambda Function URL を使う）"],
  [
    /^aws_(ecs_service|instance|db_instance|rds_cluster|apprunner_service|eks_cluster)$/,
    "常駐サービスは使わない",
  ],
  [/^aws_lambda_provisioned_concurrency_config$/, "常時課金が発生するため使わない"],
];

const HEAVY_PACKAGES =
  /^(pandas|numpy|scipy|scikit-learn|polars|pyarrow|matplotlib|torch|tensorflow|transformers|sentence-transformers|langchain.*|llama-index.*)$/;

function listFiles(dir, suffix) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === ".terraform" ? [] : listFiles(path, suffix);
    }
    return entry.name.endsWith(suffix) ? [path] : [];
  });
}

/**
 * コメントを除き、文字列内の波括弧を無効化する。
 * ARN の "log-group:/aws/lambda/*" をコメント開始と誤認しないよう、文字列を先に読む。
 */
function normalizeHcl(source) {
  return source.replace(
    /"(?:\\.|[^"\\\n])*"|\/\*[\s\S]*?\*\/|(?:#|\/\/)[^\n]*/g,
    (token) => (token.startsWith('"') ? token.replace(/[{}]/g, "_") : " ")
  );
}

function resourceBlocks(source) {
  const blocks = [];
  const header = /\bresource\s+"([^"]+)"\s+"([^"]+)"\s*\{/g;
  let match;
  while ((match = header.exec(source)) !== null) {
    let depth = 1;
    let i = header.lastIndex;
    for (; i < source.length && depth > 0; i++) {
      if (source[i] === "{") depth++;
      else if (source[i] === "}") depth--;
    }
    blocks.push({ type: match[1], name: match[2], body: source.slice(header.lastIndex, i) });
  }
  return blocks;
}

function checkInfra() {
  let hasLambda = false;
  let hasLogGroup = false;

  for (const file of listFiles(join(root, "infra"), ".tf")) {
    const path = relative(root, file);
    for (const { type, name, body } of resourceBlocks(normalizeHcl(readFileSync(file, "utf8")))) {
      const where = `${path}: ${type}.${name}`;

      for (const [pattern, reason] of FORBIDDEN_RESOURCES) {
        if (pattern.test(type)) errors.push(`${where} — ${reason}`);
      }
      if (type === "aws_lambda_function") {
        hasLambda = true;
        if (/\bvpc_config\b/.test(body)) {
          errors.push(`${where} — Lambda を VPC に配置しない（NAT Gateway が必要になる）`);
        }
      }
      if (type === "aws_cloudwatch_log_group") {
        hasLogGroup = true;
        if (!/\bretention_in_days\s*=\s*7\b/.test(body)) {
          errors.push(`${where} — retention_in_days = 7 を直接指定する`);
        }
      }
    }
  }

  if (hasLambda && !hasLogGroup) {
    errors.push(
      "infra/: aws_cloudwatch_log_group がない — 自動作成されるロググループは保持期間が無期限になる"
    );
  }
}

function checkAiServiceDependencies() {
  const file = join(root, "ai-service", "pyproject.toml");
  if (!existsSync(file)) return;

  const source = readFileSync(file, "utf8").replace(/^\s*#.*$/gm, "");
  for (const [, , spec] of source.matchAll(/(["'])(.*?)\1/g)) {
    const name = spec.match(/^[A-Za-z0-9._-]+/)?.[0].toLowerCase().replace(/[._]/g, "-");
    if (name && HEAVY_PACKAGES.test(name)) {
      errors.push(`ai-service/pyproject.toml: ${name} — 重量級ライブラリを追加しない`);
    }
  }
}

const REQUIRED_DENY = ["~/.ssh", "~/.aws", "~/.config/gh", "~/.npmrc"];
// シェルコマンドからの読取りを拒否する場所。gh は認証情報を読む必要があるため含めない
const REQUIRED_SANDBOX_DENY_READ = ["~/.ssh", "~/.aws", "~/.gnupg"];
const REVIEW_ITEMS = [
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

/** DS-930 2.3.6 / CICD-SEC-8: 外部アクションはコミット SHA で固定する。 */
function checkWorkflowPinning() {
  for (const file of listFiles(join(root, ".github"), ".yml")) {
    const path = relative(root, file);
    for (const [, ref] of readFileSync(file, "utf8").matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)) {
      if (ref.startsWith("./")) continue;
      if (!/@[0-9a-f]{40}$/.test(ref)) {
        errors.push(`${path}: ${ref} — 外部アクションはコミット SHA（40桁）で固定する`);
      }
    }
  }
}

/** DS-930 2.1.2: 指示の正本は AGENTS.md に一つ置き、200 行未満に保つ。 */
function checkAgentInstructions() {
  const agents = join(root, "AGENTS.md");
  if (existsSync(agents)) {
    const lines = readFileSync(agents, "utf8").split("\n").length - 1;
    if (lines >= 200) errors.push(`AGENTS.md: ${lines} 行 — 200 行未満に保つ（Skills や rules に分ける）`);
    // DS-930 1.7.6: 行き詰まったら止まるルールを指示ファイルに書く
    if (!/2回失敗/.test(readFileSync(agents, "utf8"))) {
      errors.push("AGENTS.md: 停止ルールがない — 「同じ修正方針で2回失敗したら止まる」を書く");
    }
  }
  const claude = join(root, "CLAUDE.md");
  if (existsSync(claude) && readFileSync(claude, "utf8").trim() !== "@AGENTS.md") {
    errors.push("CLAUDE.md: @AGENTS.md の参照だけにする（指示の正本は AGENTS.md）");
  }
}

/** DS-930 2.3.2: AI に認証情報を読ませない。 */
function checkAgentPermissions() {
  const file = join(root, ".claude", "settings.json");
  if (!existsSync(file)) return;
  let config;
  try {
    config = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    errors.push(".claude/settings.json: JSON として読めない");
    return;
  }
  const deny = config.permissions?.deny ?? [];
  if (config.permissions?.disableBypassPermissionsMode !== "disable") {
    errors.push(".claude/settings.json: permissions.disableBypassPermissionsMode が \"disable\" でない — 確認を省略するモードを使えなくする");
  }
  if (config.sandbox?.enabled !== true) {
    errors.push(".claude/settings.json: sandbox.enabled が true でない — シェルコマンドをサンドボックスに閉じ込める");
  }
  const denyRead = config.sandbox?.filesystem?.denyRead ?? [];
  for (const target of REQUIRED_SANDBOX_DENY_READ) {
    if (!denyRead.includes(target)) {
      errors.push(`.claude/settings.json: sandbox.filesystem.denyRead に ${target} がない — シェルから認証情報を読ませない`);
    }
  }
  for (const target of REQUIRED_DENY) {
    if (!deny.some((rule) => /^Read\(/.test(rule) && rule.includes(target))) {
      errors.push(`.claude/settings.json: deny に Read(${target}...) がない — 認証情報を AI に読ませない`);
    }
  }
}

/** DS-930 2.3.7: PR テンプレートに AI 生成コードのレビュー観点を載せる。 */
function checkPullRequestTemplate() {
  const file = join(root, ".github", "pull_request_template.md");
  if (!existsSync(file)) return;
  const body = readFileSync(file, "utf8");
  for (const item of REVIEW_ITEMS) {
    if (!body.includes(item)) errors.push(`.github/pull_request_template.md: レビュー観点「${item}」がない`);
  }
}

/** DS-930 1.4.3: AI 実行コマンドの監査ログは Git に載せない。 */
function checkAuditLogIgnored() {
  const file = join(root, ".gitignore");
  if (existsSync(file) && !/^\/?\.claude\/logs\/?$/m.test(readFileSync(file, "utf8"))) {
    errors.push(".gitignore: .claude/logs/ がない — 監査ログをコミットさせない");
  }
}

checkInfra();
checkAiServiceDependencies();
checkWorkflowPinning();
checkAgentInstructions();
checkAgentPermissions();
checkPullRequestTemplate();
checkAuditLogIgnored();

if (errors.length > 0) {
  console.error("制約違反（AGENTS.md の「制約」を参照）:");
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log("制約チェック: OK");
