import { NextResponse } from 'next/server'
import { addMemo, listMemo } from '../../lib/memo-db'

export const dynamic = 'force-dynamic'

// 同一个 IP 20 秒只能留一句，够挡住手滑和灌水。
// 这个表只活在这个进程里，所以顺手把过期的清掉，别让它一直长。
const recent = new Map()
const COOLDOWN = 20 * 1000

function sweep() {
  const now = Date.now()
  for (const [ip, at] of recent) {
    if (now - at > COOLDOWN * 6) recent.delete(ip)
  }
  if (recent.size > 5000) recent.clear()
}

export async function GET() {
  try {
    return NextResponse.json({ data: await listMemo() })
  } catch {
    return NextResponse.json({ error: '没读到留言' }, { status: 500 })
  }
}

export async function POST(request) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'local'

  const last = recent.get(ip) || 0
  if (Date.now() - last < COOLDOWN) {
    return NextResponse.json({ error: '刚留过一句，歇二十秒再说。' }, { status: 429 })
  }

  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: '格式不对' }, { status: 400 })
  }

  const author = String(body?.author || '').trim()
  const mail = String(body?.mail || '').trim()
  const text = String(body?.text || '').trim()

  if (!author || author.length > 20) return NextResponse.json({ error: '称呼请填 1–20 个字' }, { status: 400 })
  // core 用邮箱认评论者，空邮箱会被它当 500 打回来。这里明确必填，
  // 前端也拦一次；不再用共享占位邮箱绕开身份机制（第二阶段收尾修）。
  if (!mail) return NextResponse.json({ error: '邮箱请填一下（不会公开）' }, { status: 400 })
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) {
    return NextResponse.json({ error: '邮箱格式好像不对' }, { status: 400 })
  }
  if (!text || text.length > 500) return NextResponse.json({ error: '留言请填 1–500 字' }, { status: 400 })

  try {
    const row = await addMemo({ author, mail, text })
    sweep()
    recent.set(ip, Date.now())
    return NextResponse.json({ data: row })
  } catch {
    return NextResponse.json({ error: '没存上，稍后再试' }, { status: 500 })
  }
}
