import fs from 'node:fs'
import path from 'node:path'
import bundledFont from './font-manifest.json'
import bundledOg from './og-manifest.json'

// 2026-12-04：字体/分享卡改成「运行时读持久资源目录」。
// 服务器上 /srv/mx/assets 由 yehang-550-assets-push.cjs 原子更新，不随前端 release 删除；
// 读不到、格式不对、或本机开发没有这个目录时，回退到随构建打包的 manifest（v104 行为）。
const ASSETS_DIR = process.env.YEHANG_ASSETS_DIR || '/srv/mx/assets'
const FONT_RE = /^\/font\/[A-Za-z0-9._-]+\.woff2$/
const OG_RE = /^\/og\/[A-Za-z0-9._-]+\.png$/

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

export function loadFontManifest() {
  const m = readJson(path.join(ASSETS_DIR, 'font', 'manifest.json'))
  if (m && typeof m.file === 'string' && FONT_RE.test(m.file)) {
    // 韩文那份是可选件：文件路径不合规就当没有，不让它污染 @font-face
    const korean = m.korean
    if (!(korean && typeof korean.file === 'string' && FONT_RE.test(korean.file))) delete m.korean
    return m
  }
  return bundledFont
}

export function loadOgManifest() {
  const m = readJson(path.join(ASSETS_DIR, 'og', 'manifest.json'))
  if (m && m.posts && typeof m.posts === 'object' && !Array.isArray(m.posts)) {
    const posts = {}
    for (const [slug, v] of Object.entries(m.posts)) {
      if (v && typeof v.png === 'string' && OG_RE.test(v.png)) posts[slug] = v
    }
    return { ...m, posts }
  }
  return bundledOg
}
