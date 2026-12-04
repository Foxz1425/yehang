import { NextResponse } from 'next/server'
import { addQuote, listBookQuotes } from '../../lib/quote-db'

export const dynamic = 'force-dynamic'

// 可选：设置 QUOTE_TOKEN 后，脚本可以用 x-quote-token 批量追加句子。
// 不设就只保留 GET（页面照常读后台那一页）；日常改句子在后台「页面 · 一言的句子」里改。
function readToken() {
  return process.env.QUOTE_TOKEN || ''
}

export async function GET() {
  try {
    return NextResponse.json({ data: await listBookQuotes() })
  } catch {
    return NextResponse.json({ error: '没读到' }, { status: 500 })
  }
}

export async function POST(request) {
  const token = readToken()
  if (!token || request.headers.get('x-quote-token') !== token) {
    return NextResponse.json({ error: '口令不对' }, { status: 401 })
  }

  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: '格式不对' }, { status: 400 })
  }

  const text = String(body?.text || '').trim()
  const author = String(body?.author || '').trim().slice(0, 40)
  const source = String(body?.source || '').trim().slice(0, 60)
  if (!text || text.length > 120) {
    return NextResponse.json({ error: '正文请填 1–120 字' }, { status: 400 })
  }
  if (text.includes('\n') || text.includes('——')) {
    return NextResponse.json({ error: '一句一行，别带换行和 ——' }, { status: 400 })
  }

  try {
    return NextResponse.json({ data: await addQuote({ text, author, source }) })
  } catch {
    return NextResponse.json({ error: '没写进去' }, { status: 500 })
  }
}
