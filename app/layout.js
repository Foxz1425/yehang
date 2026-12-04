import './globals.css'
import './additions.css'
import SiteHeader from '../components/site-header'
import SiteFooter from '../components/site-footer'
import LoadVeil from '../components/load-veil'
import StatusRail from '../components/status-rail'
import { SiteLang } from '../components/site-lang'
import SiteStats from '../components/site-stats'
import TrackEvents from '../components/track-events'
import { loadFontManifest } from '../lib/assets'
import {
  footerText,
  getSiteConfig,
  isOn,
  navItems,
  siteDescription,
  siteName,
  siteUrl,
} from '../lib/site-config'

export const dynamic = 'force-dynamic'

function langNames() {
  const cfg = getSiteConfig()
  const name = cfg.site.name
  if (typeof name === 'string') return { zh: name, en: name, ja: name, ko: name }
  return {
    zh: name?.zh || '',
    en: name?.en || name?.zh || '',
    ja: name?.ja || name?.zh || '',
    ko: name?.ko || name?.zh || '',
  }
}

export async function generateMetadata() {
  const cfg = getSiteConfig()
  const title = siteName('zh')
  const description = siteDescription('zh')
  const ogImage = cfg.site.ogImage || '/og/site.png'
  const locale = (cfg.site.locale || 'zh-CN').replace('-', '_')
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: title, template: `%s · ${title}` },
    description,
    icons: { icon: cfg.site.icon || '/icon.png' },
    // RSS 自己发现：/feed.xml 一直有，head 里没有 alternate，阅读器得手动贴地址
    // 只挂 types，别在这里写 canonical——子页面会整块继承，全站都会被指到首页
    alternates: {
      types: { 'application/rss+xml': [{ url: '/feed.xml', title: `${title} · RSS` }] },
    },
    openGraph: {
      title,
      description,
      siteName: title,
      type: 'website',
      locale,
      url: '/',
      images: [{ url: ogImage, width: 1200, height: 630, type: 'image/png', alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [{ url: ogImage, width: 1200, height: 630, type: 'image/png', alt: title }],
    },
  }
}

const themeScript = `
(function () {
  try {
    var stored = localStorage.getItem('theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = stored || (prefersDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#16140f' : '#f1f0ec');
  } catch (e) {}
})();
`

export default async function RootLayout({ children }) {
  const cfg = getSiteConfig()
  const names = langNames()
  const title = siteName('zh')
  const accent = cfg.theme?.accent || '#a8475a'
  const note = { zh: footerText('note', 'zh'), en: footerText('note', 'en'), ja: footerText('note', 'ja'), ko: footerText('note', 'ko') }
  const tagline = { zh: footerText('tagline', 'zh'), en: footerText('tagline', 'en'), ja: footerText('tagline', 'ja'), ko: footerText('tagline', 'ko') }
  const items = navItems()
  const showStats = isOn('stats') && Boolean(cfg.integrations?.umami?.siteId)

  // 可选：运行时读 YEHANG_ASSETS_DIR/font/manifest.json（外部脚本推送后立即生效，无需 rebuild）；
  // 没设或读不到时回退到打包进构建的 lib/font-manifest.json。
  const fontManifest = loadFontManifest()
  const FONT_URL = fontManifest.file
  // 韩文单独一份：Noto Serif SC 没有谚文，Windows 会掉到 Malgun Gothic（黑体）。
  // 这份只声明谚文的 unicode-range，中文页不触发下载；切到韩文（html[lang='ko']）才用。
  const KOREAN_URL = fontManifest.korean?.file
  // 中文页上本来就看得见的谚文（页脚语言按钮、韩文留言）：单独一份极小内联件，
  // unicode-range 精确到那几个字，中文页只会下 1–2KB。
  const KOREAN_INLINE = fontManifest.koreanInline
  const koreanInlineRange =
    KOREAN_INLINE && typeof KOREAN_INLINE.chars === 'string'
      ? [...KOREAN_INLINE.chars]
          .map((c) => c.codePointAt(0))
          .filter((cp) => cp >= 0x1100 && cp <= 0xd7ff)
          .map((cp) => `U+${cp.toString(16).toUpperCase()}`)
          .join(',')
      : ''
  const FONT_FACE =
    `@font-face{font-family:'Noto Serif SC';font-style:normal;font-weight:400 500;font-display:swap;src:url('${FONT_URL}') format('woff2')}` +
    (KOREAN_URL
      ? `@font-face{font-family:'YH Korean Serif Web';font-style:normal;font-weight:400 500;font-display:swap;unicode-range:U+1100-11FF,U+3130-318F,U+A960-A97F,U+AC00-D7A3,U+D7B0-D7FF;src:url('${KOREAN_URL}') format('woff2')}`
      : '') +
    (KOREAN_INLINE?.file && koreanInlineRange
      ? `@font-face{font-family:'YH Korean Serif Inline';font-style:normal;font-weight:400 500;font-display:swap;unicode-range:${koreanInlineRange};src:url('${KOREAN_INLINE.file}') format('woff2')}`
      : '')

  return (
    <html lang={cfg.site.locale || 'zh-CN'} className="is-booting" suppressHydrationWarning>
      <head>
        <link rel="image_src" href={`${siteUrl()}${cfg.site.ogImage || '/og/site.png'}`} />
        <meta itemProp="image" content={`${siteUrl()}${cfg.site.ogImage || '/og/site.png'}`} />
        {/* 字体自己托管（v68）：一个文件 ~680KB，同源、可长缓存。
            原来走 fonts.googleapis.cn 的 202 段子集，首页要下 1.3MB，
            还得先阻塞渲染去拉 220KB 的 @font-face 表——手机上就是它最卡。
            v89 起 @font-face 直接写进 head：文件名带内容哈希，省掉 font.css 这一层缓存。 */}
        <link rel="preload" href={FONT_URL} as="font" type="font/woff2" crossOrigin="anonymous" />
        <style dangerouslySetInnerHTML={{ __html: `:root{--accent:${accent}}${FONT_FACE}` }} />
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#f1f0ec" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* 没有 JS 时：入场元素直接显示、载入那张纸不盖着。
            首页的「最近写的 / 关于我 / 题记」原来要 IntersectionObserver 才可见，
            脚本挂了就是一片空白；这条兜底不依赖任何脚本。 */}
        <noscript>
          <style>{`html.is-booting .reveal,.reveal{opacity:1;transform:none;clip-path:none}.veil{display:none}`}</style>
        </noscript>
      </head>
      <body>
        <LoadVeil />
        <a className="skip" href="#main">
          跳到正文
        </a>
        <SiteHeader title={title} names={names} items={items} />
        <main id="main">{children}</main>
        <StatusRail siteName={title} />
        <SiteFooter
          author={cfg.author?.name || ''}
          names={names}
          note={note}
          tagline={tagline}
          icp={cfg.footer?.icp || ''}
          since={Number(cfg.site.since) || new Date().getFullYear()}
          items={navItems()}
        />
        <SiteLang names={names} />
        {showStats ? <SiteStats siteName={title} scriptUrl={cfg.integrations.umami.scriptUrl} siteId={cfg.integrations.umami.siteId} /> : null}
        {/* 全站点击统计：现在只认 RSS，用事件委托，不把页头页脚改成客户端组件 */}
        <TrackEvents />
      </body>
    </html>
  )
}
