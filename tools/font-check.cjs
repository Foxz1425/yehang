#!/usr/bin/env node
/**
 * 缺字检查：数据库里已经发布/显示的文字，当前字体子集里有没有。
 *
 * 只读数据库，不重新切字体。适合：
 *   - 发完新文章后，看要不要补字；
 *   - 换主题、加导航、改文案后，先查一遍再构建。
 *
 * 用法：
 *   npm run font:check
 * 退出码：0 = 没有缺字；2 = 有缺字（会列出前 200 个）。
 */
const fs = require('node:fs')
const path = require('node:path')
const { collectDbText } = require('./font-db.cjs')

const ROOT = path.join(__dirname, '..')
const COVERAGE = path.join(__dirname, 'font-chars.json')
const MANIFEST = path.join(ROOT, 'lib', 'font-manifest.json')

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

const isHangul = (cp) =>
  (cp >= 0x1100 && cp <= 0x11ff) ||
  (cp >= 0x3130 && cp <= 0x318f) ||
  (cp >= 0xa960 && cp <= 0xa97f) ||
  (cp >= 0xac00 && cp <= 0xd7a3) ||
  (cp >= 0xd7b0 && cp <= 0xd7ff)

async function main() {
  const coverage = readJson(COVERAGE)
  if (!coverage || typeof coverage.chars !== 'string') {
    console.error('缺 tools/font-chars.json。先跑一次 npm run font:build（或从仓库里取回这份收字清单）。')
    process.exit(1)
  }
  const manifest = readJson(MANIFEST) || {}
  const have = new Set(coverage.chars)
  const koreanHave = new Set(manifest.korean?.chars || '')

  console.log('从数据库收字…')
  const text = await collectDbText()
  const missing = new Set()
  const missingKorean = new Set()
  for (const ch of text) {
    const cp = ch.codePointAt(0)
    if (cp < 0x20) continue
    if (isHangul(cp)) {
      if (!koreanHave.has(ch)) missingKorean.add(ch)
      continue
    }
    if (!have.has(ch)) missing.add(ch)
  }

  if (!missing.size && !missingKorean.size) {
    console.log(`OK：数据库文字都在当前子集里（中文 ${have.size} 字 / 韩文 ${koreanHave.size} 音）。`)
    return
  }

  if (missing.size) {
    const list = [...missing]
    console.log(`中文缺 ${list.length} 字：${list.slice(0, 200).join('')}${list.length > 200 ? '…' : ''}`)
  }
  if (missingKorean.size) {
    const list = [...missingKorean]
    console.log(`韩文缺 ${list.length} 音：${list.slice(0, 200).join('')}${list.length > 200 ? '…' : ''}`)
  }
  console.log('补字：npm run setup:tools && npm run font:build -- --from-db；把 public/font 一起部署。')
  process.exit(2)
}

main().catch((error) => {
  console.error(`检查失败：${error.message}`)
  process.exit(1)
})
