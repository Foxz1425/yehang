import { NextResponse } from 'next/server'
import { siteUrl } from '../../lib/site-config'
import { isLocalMock } from '../../lib/local/mock-db'

export const dynamic = 'force-dynamic'

// 友链申请：访客填完直接递到后台「待审核」（mx-core 的 links/audit，公开接口），
// 站长在后台「互动 → 友链 → 待审核」点通过，前台才有这一颗。不再发邮件。
const API_BASE = process.env.MX_API_URL || 'http://127.0.0.1:2333/api/v3'
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const ORIGIN = siteUrl()

// 同一个 IP 30 秒只能递一份，挡手滑；重复的申请 core 那边也会拦。
const recent = new Map()
const COOLDOWN = 30 * 1000

function sweep() {
  const now = Date.now()
  for (const [ip, at] of recent) {
    if (now - at > COOLDOWN * 6) recent.delete(ip)
  }
  if (recent.size > 5000) recent.clear()
}

const CODE = {
  DUPLICATE_LINK: 'dup',
  SUBPATH_LINK_DISABLED: 'subpath',
  LINK_APPLY_DISABLED: 'closed',
  VALIDATION_FAILED: 'bad',
}

export async function POST(request) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'local'

  const last = recent.get(ip) || 0
  if (Date.now() - last < COOLDOWN) {
    return NextResponse.json({ error: '忙', code: 'slow' }, { status: 429 })
  }

  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: '格式不对', code: 'bad' }, { status: 400 })
  }

  const name = String(body?.name || '').trim().slice(0, 40)
  const url = String(body?.url || '').trim().slice(0, 200)
  const desc = String(body?.desc || '').trim().slice(0, 80)
  const avatar = String(body?.avatar || '').trim().slice(0, 200)

  if (!name || !url) {
    return NextResponse.json({ error: '还差一句', code: 'bad' }, { status: 400 })
  }
  if (!/^https?:\/\/[^\s]+$/i.test(url)) {
    return NextResponse.json({ error: '网址没带 http', code: 'url' }, { status: 400 })
  }

  // demo 模式不接后台：假装收下，不写任何 core，也不发通知。
  if (isLocalMock()) {
    sweep()
    recent.set(ip, Date.now())
    return NextResponse.json({ ok: true, demo: true })
  }

  let res
  try {
    res = await fetch(`${API_BASE}/links/audit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', origin: ORIGIN, 'user-agent': UA },
      body: JSON.stringify({
        name,
        url,
        author: name,
        description: desc || undefined,
        avatar: avatar || undefined,
      }),
      cache: 'no-store',
    })
  } catch {
    return NextResponse.json({ error: '没送出去', code: 'fail' }, { status: 502 })
  }

  if (res.ok) {
    sweep()
    recent.set(ip, Date.now())
    return NextResponse.json({ ok: true })
  }

  const json = await res.json().catch(() => null)
  const code = CODE[json?.error?.code] || 'fail'
  return NextResponse.json({ error: '没送出去', code }, { status: code === 'fail' ? 502 : 400 })
}
