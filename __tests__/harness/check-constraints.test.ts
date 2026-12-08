import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const SCRIPT = join(__dirname, "../../scripts/check-constraints.mjs");

const LOG_GROUP = `
resource "aws_cloudwatch_log_group" "ai" {
  name              = "/aws/lambda/ai"
  retention_in_days = 7
}
`;

function check(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), "constraints-"));
  try {
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), content);
    }
    const result = spawnSync("node", [SCRIPT, root], { encoding: "utf8" });
    return { status: result.status, stderr: result.stderr };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

describe("check-constraints", () => {
  it("infra/ も ai-service/ もなければ成功する", () => {
    expect(check({}).status).toBe(0);
  });

  it("制約に沿った Terraform は成功する", () => {
    const result = check({
      "infra/main.tf": `
        # resource "aws_nat_gateway" "commented_out" {}
        /* resource "aws_api_gateway_rest_api" "commented_out" {} */
        resource "aws_lambda_function" "ai" {
          function_name = "ai-\${var.env}"
        }
        ${LOG_GROUP}
      `,
    });
    expect(result).toEqual({ status: 0, stderr: "" });
  });

  it.each([
    "aws_nat_gateway",
    "aws_api_gateway_rest_api",
    "aws_apigatewayv2_api",
    "aws_ecs_service",
    "aws_lambda_provisioned_concurrency_config",
  ])("%s を検出する", (type) => {
    const result = check({ "infra/modules/x/main.tf": `resource "${type}" "x" {}` });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(type);
  });

  it("文字列内の /* の後ろにある禁止リソースも検出する", () => {
    const result = check({
      "infra/main.tf": `
        locals { arn = "arn:aws:logs:*:*:log-group:/aws/lambda/*" }
        resource "aws_nat_gateway" "x" {}
        /* end */
      `,
    });
    expect(result.status).toBe(1);
  });

  it("Lambda の vpc_config を検出する", () => {
    const result = check({
      "infra/main.tf": `
        resource "aws_lambda_function" "ai" {
          environment { variables = { A = "}" } }
          vpc_config {
            subnet_ids = []
          }
        }
        ${LOG_GROUP}
      `,
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("VPC");
  });

  it.each(["", "retention_in_days = 70", "retention_in_days = 0"])(
    "ログ保持期間が7日でなければ失敗する（%p）",
    (line) => {
      const result = check({
        "infra/main.tf": `resource "aws_cloudwatch_log_group" "ai" {\n  ${line}\n}`,
      });
      expect(result.status).toBe(1);
    }
  );

  it("Lambda があるのにロググループがなければ失敗する", () => {
    const result = check({ "infra/main.tf": `resource "aws_lambda_function" "ai" {}` });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("無期限");
  });

  it("重量級ライブラリを検出する", () => {
    const result = check({
      "ai-service/pyproject.toml": `dependencies = [\n  "psycopg[binary]>=3.2",\n  "pandas>=2",\n]`,
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("pandas");
    expect(result.stderr).not.toContain("psycopg");
  });
});
