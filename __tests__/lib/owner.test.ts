import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { isOwnerCookie, isOwnerKey, ownerToken } from "@/lib/owner";
import { proxy } from "@/proxy";

jest.mock("next/headers", () => ({ cookies: jest.fn() }));

const OLD_ENV = process.env;
const env = (vars: Record<string, string | undefined>) => {
  process.env = { ...OLD_ENV, ...vars } as NodeJS.ProcessEnv;
};

afterEach(() => {
  process.env = OLD_ENV;
});

describe("ownerToken / isOwnerKey", () => {
  test("Cookie の値はキーのハッシュで、キーそのものではない", () => {
    env({ OWNER_KEY: "secret-key" });

    expect(ownerToken()).toBe(
      createHash("sha256").update("secret-key").digest("hex")
    );
    expect(ownerToken()).not.toContain("secret-key");
  });

  test("一致するキーだけを受け付ける", () => {
    env({ OWNER_KEY: "secret-key" });

    expect(isOwnerKey("secret-key")).toBe(true);
    expect(isOwnerKey("secret-kez")).toBe(false);
    expect(isOwnerKey("")).toBe(false);
    expect(isOwnerKey(null)).toBe(false);
  });

  test("OWNER_KEY が未設定なら、どのキーも受け付けない", () => {
    env({ OWNER_KEY: undefined });

    expect(isOwnerKey("anything")).toBe(false);
    expect(ownerToken()).toBeNull();
  });
});

describe("isOwnerCookie", () => {
  test("ハッシュが一致する Cookie だけが所有者", () => {
    env({ OWNER_KEY: "secret-key" });

    expect(isOwnerCookie(ownerToken()!)).toBe(true);
    expect(isOwnerCookie("secret-key")).toBe(false);
    expect(isOwnerCookie(undefined)).toBe(false);
  });

  test("OWNER_KEY が未設定なら、開発環境は所有者、本番環境は閲覧者", () => {
    env({ OWNER_KEY: undefined, NODE_ENV: "development" });
    expect(isOwnerCookie(undefined)).toBe(true);

    env({ OWNER_KEY: undefined, NODE_ENV: "production" });
    expect(isOwnerCookie(undefined)).toBe(false);
    expect(isOwnerCookie("anything")).toBe(false);
  });
});

describe("proxy", () => {
  const at = (query: string) =>
    new NextRequest(`http://localhost:3000/?genre=ai${query}`);

  test("正しいキーなら Cookie を設定し、key を除いた URL へ移動する", () => {
    env({ OWNER_KEY: "secret-key", NODE_ENV: "production" });

    const res = proxy(at("&key=secret-key"));

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/?genre=ai");
    const cookie = res.cookies.get("owner");
    expect(cookie?.value).toBe(ownerToken());
    expect(res.headers.get("set-cookie")).toMatch(/HttpOnly/i);
    expect(res.headers.get("set-cookie")).toMatch(/Secure/i);
    expect(res.headers.get("set-cookie")).toMatch(/Max-Age=31536000/);
  });

  test("間違ったキーでは Cookie を設定せず、そのまま表示する", () => {
    env({ OWNER_KEY: "secret-key" });

    const res = proxy(at("&key=wrong"));

    expect(res.headers.get("location")).toBeNull();
    expect(res.cookies.get("owner")).toBeUndefined();
  });
});
