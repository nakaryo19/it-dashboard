import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Next.js が AGENTS.md に「CLI の通知に従え」という指示を自動追記するのを防ぐ。
    // 更新の判断は人が行う。
    agentUpgrade: false,
  },
};

export default nextConfig;
