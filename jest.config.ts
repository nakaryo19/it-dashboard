import type { Config } from "jest";

const config: Config = {
  preset: "ts-jest",
  testEnvironment: "node",
  // コンポーネントのテスト（.tsx）はファイル先頭の @jest-environment jsdom で環境を切り替える
  testMatch: ["**/__tests__/**/*.test.ts", "**/__tests__/**/*.test.tsx"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
  },
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        // プロジェクトの tsconfig.json を使用（next-env.d.ts → RouteContext が利用可能）
        tsconfig: "<rootDir>/tsconfig.json",
      },
    ],
  },
  testPathIgnorePatterns: [
    "/node_modules/",
    "/app/generated/",
    "/.next/",
  ],
};

export default config;
