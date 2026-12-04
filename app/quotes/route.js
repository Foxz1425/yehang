import { NextResponse } from 'next/server'
import { readFileSync } from 'node:fs'
import { addQuote, listBookQuotes } from '../../lib/quote-db'

export const dynamic = 'force-dynamic'

// 写入口令放在 /srv/mx/quote-token（root 600），不进代码库。
// v92 起：真正的改法是在后台「页面 · 一言的句子」里直接改，这一层留给脚本批量塞句子。
function readToken() {
  if (process.env.QUOTE_TOKEN) return process.env.QUOTE_TOKEN
  try {
    return readFileSync('/srv/mx/quote-token', 'utf8').trim()
  } catch {
    return ''
  }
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
