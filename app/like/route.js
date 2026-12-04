import { NextResponse } from 'next/server'
import { addLike, likeState } from '../../lib/like-db'

export const dynamic = 'force-dynamic'

// 人数是实时的，别让浏览器或中间的代理留一份
const NO_STORE = { 'cache-control': 'no-store' }

// 页面自己也是本机反代进来的，真实 IP 由 nginx 塞在这两个头里
function ipOf(request) {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'local'
  )
}

// v97：一台浏览器一票。前端在 localStorage 里放一个随机 id，随请求带上来（只存它的哈希）
function visitorOf(request) {
  return request.headers.get('x-yehang-visitor') || ''
}

export async function GET(request) {
  try {
    return NextResponse.json(await likeState(ipOf(request), visitorOf(request)), { headers: NO_STORE })
  } catch {
    return NextResponse.json({ count: 0, liked: false }, { headers: NO_STORE })
  }
}

export async function POST(request) {
  try {
    return NextResponse.json(await addLike(ipOf(request), visitorOf(request)), { headers: NO_STORE })
  } catch (error) {
    console.error('[like] 记不上：', error?.message || error)
    return NextResponse.json({ count: 0, liked: false, error: '没记上' }, { status: 500, headers: NO_STORE })
  }
}
