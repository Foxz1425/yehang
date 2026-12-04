/**
 * 字体子集构建（模板版）
 *
 * 和 2.0 的 font-build.cjs 不同：不启动浏览器抓页面，直接扫仓库里的文本收字。
 * 好处是可在 CI / 没有 Edge 的机器上跑，产物可复现；代价是动态内容（后台新文章）
 * 不在这次收字里——发文后重跑一次即可。
 *
 * 用法：
 *   npm run font:build
 *   npm run font:build -- --from-db        # 额外收数据库里的文章/页面/评论/译文
 *   npm run font:build -- --with-common    # 额外收 GB2312 一级字，给新文章兜底
 *   npm run font:build -- --from-db --with-common
 *   YEHANG_FONT_SRC=... YEHANG_KOREAN_FONT_SRC=... npm run font:build
 *
 * 源字体不进仓库：Noto Serif SC / KR 的可变字体 TTF 需要自己下载后放进
 * tools/fonts-src/（这两个文件已经被 .gitignore 忽略）。
 */
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const subsetFont = require('subset-font')
const { collectDbText } = require('./font-db.cjs')

const ROOT = path.join(__dirname, '..')
const OUT = path.join(ROOT, 'public', 'font')
const MANIFEST = path.join(ROOT, 'lib', 'font-manifest.json')
const CHARS_JSON = path.join(__dirname, 'font-chars.json')

const SC_CANDIDATES = [
  process.env.YEHANG_FONT_SRC,
  path.join(__dirname, 'fonts-src', 'NotoSerifSC-VF.ttf'),
].filter(Boolean)
const KR_CANDIDATES = [
  process.env.YEHANG_KOREAN_FONT_SRC,
  path.join(__dirname, 'fonts-src', 'NotoSerifKR-VF.ttf'),
].filter(Boolean)

const SCAN_DIRS = ['app', 'components', 'lib', 'mock']
const SCAN_FILES = ['site.config.json', 'README.md']
const EXTRA_RANGES = [
  [0x20, 0x7e], // 拉丁
  [0xa0, 0xff],
  [0x2010, 0x2027],
  [0x2030, 0x203a],
  [0x2044, 0x2044],
  [0x20ac, 0x20ac],
  [0x2116, 0x2116],
  [0x2190, 0x2193],
  [0x25a0, 0x25cf],
  [0x3000, 0x30ff],
  [0xfe30, 0xfe4f],
  [0xff00, 0xffef],
]

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else if (/\.(js|mjs|cjs|jsx|ts|tsx|css|json|md|txt)$/.test(entry.name)) out.push(full)
  }
  return out
}

function gb2312Level1() {
  const dec = new TextDecoder('gbk')
  let out = ''
  for (let hi = 0xb0; hi <= 0xd7; hi++) {
    for (let lo = 0xa1; lo <= 0xfe; lo++) {
      const s = dec.decode(Buffer.from([hi, lo]))
      if (s.length === 1 && /[\u4e00-\u9fff]/.test(s)) out += s
    }
  }
  return out
}

function collect(extraText = '') {
  const chars = new Set()
  for (const [a, b] of EXTRA_RANGES) {
    for (let cp = a; cp <= b; cp++) chars.add(String.fromCodePoint(cp))
  }
  for (const dir of SCAN_DIRS) {
    for (const file of walk(path.join(ROOT, dir))) {
      for (const ch of fs.readFileSync(file, 'utf8')) chars.add(ch)
    }
  }
  for (const file of SCAN_FILES) {
    const full = path.join(ROOT, file)
    if (fs.existsSync(full)) for (const ch of fs.readFileSync(full, 'utf8')) chars.add(ch)
  }
  for (const ch of extraText) chars.add(ch)
  // 默认只收仓库里真实出现的字（和线上「按用字收子集」一致，体积最小）。
  // 想给还没写到的常用字兜底，就加 --with-common（GB2312 一级字，体积约翻倍）。
  if (process.argv.includes('--with-common')) {
    for (const ch of gb2312Level1()) chars.add(ch)
  }
  return chars
}

const isHangul = (cp) =>
  (cp >= 0x1100 && cp <= 0x11ff) ||
  (cp >= 0x3130 && cp <= 0x318f) ||
  (cp >= 0xa960 && cp <= 0xa97f) ||
  (cp >= 0xac00 && cp <= 0xd7a3) ||
  (cp >= 0xd7b0 && cp <= 0xd7ff)

function hangulFrom(text) {
  const set = new Set()
  for (const ch of text) if (isHangul(ch.codePointAt(0))) set.add(ch)
  return set
}

function hangulFromFiles(files) {
  const set = new Set()
  for (const file of files) {
    const full = path.join(ROOT, file)
    if (fs.existsSync(full)) for (const ch of hangulFrom(fs.readFileSync(full, 'utf8'))) set.add(ch)
  }
  return set
}

function writeWoff2(out, prefix) {
  fs.mkdirSync(OUT, { recursive: true })
  const sha8 = crypto.createHash('sha256').update(out).digest('hex').slice(0, 8)
  const file = `/font/${prefix}.${sha8}.woff2`
  fs.writeFileSync(path.join(OUT, `${prefix}.${sha8}.woff2`), out)
  // 清掉旧 hash 的同名字体，目录里只留当前一份
  for (const name of fs.readdirSync(OUT)) {
    if (name.startsWith(`${prefix}.`) && name !== `${prefix}.${sha8}.woff2`) fs.rmSync(path.join(OUT, name))
  }
  return { file, bytes: out.length }
}

async function main() {
  const sc = SC_CANDIDATES.find((p) => fs.existsSync(p))
  const kr = KR_CANDIDATES.find((p) => fs.existsSync(p))
  if (!sc) {
    console.error('缺 NotoSerifSC-VF.ttf：设 YEHANG_FONT_SRC 或放到 tools/fonts-src/')
    process.exit(1)
  }

  let dbText = ''
  if (process.argv.includes('--from-db')) {
    console.log('从数据库收字（文章 / 页面 / 评论 / 译文）…')
    dbText = await collectDbText()
    console.log(`数据库正文合计 ${dbText.length.toLocaleString()} 字符`)
  }

  const chars = collect(dbText)
  const text = [...chars].join('')
  const han = [...chars].filter((c) => c.codePointAt(0) >= 0x3400 && c.codePointAt(0) <= 0x9fff).length
  const source = fs.readFileSync(sc)
  const out = await subsetFont(source, text, {
    targetFormat: 'woff2',
    variationAxes: { wght: { min: 400, max: 500 } },
    noHinting: true,
    keepFeatures: [],
  })
  const scFile = writeWoff2(out, 'noto-serif-sc')
  console.log(`中文子集：${chars.size} 字（汉字 ${han}）→ ${(out.length / 1024).toFixed(1)}KB ${scFile.file}`)

  let korean = null
  let koreanInline = null
  if (kr) {
    const koreanChars = hangulFromFiles(walk(path.join(ROOT, 'mock')).concat(['lib/lang-dict.js', 'site.config.json']))
    for (const ch of hangulFrom(dbText)) koreanChars.add(ch)
    if (koreanChars.size) {
      const kOut = await subsetFont(fs.readFileSync(kr), [...koreanChars].join(''), {
        targetFormat: 'woff2',
        variationAxes: { wght: { min: 400, max: 500 } },
        noHinting: true,
        keepFeatures: [],
      })
      const file = writeWoff2(kOut, 'yh-korean-serif')
      korean = { file: file.file, bytes: file.bytes, chars: [...koreanChars].join('') }
      console.log(`韩文子集：${koreanChars.size} 音 → ${(kOut.length / 1024).toFixed(1)}KB`)
    }
    // 中文页上看得见的谚文只有语言按钮那几个字（한국어）；单独一份 1–2KB 的极小件，
    // 别把整份韩文子集再下一次。
    const inlineChars = new Set([...hangulFrom('한국어'), ...hangulFromFiles(['site.config.json'])])
    if (inlineChars.size) {
      const iOut = await subsetFont(fs.readFileSync(kr), [...inlineChars].join(''), {
        targetFormat: 'woff2',
        variationAxes: { wght: { min: 400, max: 500 } },
        noHinting: true,
        keepFeatures: [],
      })
      const file = writeWoff2(iOut, 'yh-korean-inline')
      koreanInline = { file: file.file, bytes: file.bytes, chars: [...inlineChars].join('') }
      console.log(`韩文界面件：${inlineChars.size} 音 → ${(iOut.length / 1024).toFixed(1)}KB`)
    }
  } else {    console.warn('没有 Noto Serif KR 源文件，跳过韩文那份')
  }

  const manifest = {
    file: scFile.file,
    bytes: scFile.bytes,
    chars: chars.size,
    han,
    built: new Date().toISOString(),
    ...(korean ? { korean } : {}),
    ...(koreanInline ? { koreanInline } : {}),
  }
  fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`)
  fs.writeFileSync(CHARS_JSON, `${JSON.stringify({ count: chars.size, han, chars: text }, null, 2)}\n`)
  console.log(`manifest 已写入 ${path.relative(ROOT, MANIFEST)}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
