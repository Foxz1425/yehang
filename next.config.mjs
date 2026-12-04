/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // 本机常驻着一个旧 dev server 占着 .next（进程在别的权限上下文里，杀不掉）；
  // 验收构建用独立目录，避免两边互相覆盖 —— 这正是之前「CSS 全丢、字体缺失」的成因。
  distDir: process.env.NEXT_DIST_DIR || '.next',
  reactStrictMode: true,
  poweredByHeader: false,
  // site.config.json 是运行时读的；standalone 不会自动带仓库根的文件，必须显式追踪
  outputFileTracingIncludes: {
    '/*': ['./site.config.json'],
  },
  async headers() {
    return [
      {
        // 分享卡片一年也不变几次，别让抓取端每次都回源（默认是 max-age=0）
        source: '/og/:path*',
        headers: [{ key: 'cache-control', value: 'public, max-age=604800' }],
      },
      {
        // 自托管字体（v68/v89）：文件名带内容哈希（/font/noto-serif-sc.<hash8>.woff2），
        // 换字就换 URL，可以永久缓存——别再固定文件名 + 缓存一天，
        // 那样补了新字浏览器也拿不到，字会静悄悄回落到系统宋体（坑 81）。
        source: '/font/:path*',
        headers: [{ key: 'cache-control', value: 'public, max-age=31536000, immutable' }],
      },
    ]
  },
}

export default nextConfig
