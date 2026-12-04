import { NextResponse } from 'next/server'
import { isLocalMock } from '../../../../lib/local/mock-db'
import { postComments } from '../../../../mock/fixtures.js'

/**
 * /api/v3 的最小转发层。
 *
 * 生产上这个前缀由 nginx 直接反代给 mx-core，Next 根本看不到；本地预览没有 nginx，
 * 文章里的图片（/api/v3/objects/...）和留言（/api/v3/comments/...）必须从这里转给
 * 隔离环境的 core（MX_API_URL）。只放行这两类公开只读/公开写入接口，不做通用代理，
 * 免得把后台接口顺带暴露出来。
 *
 * YEHANG_LOCAL_MOCK=1 时仍走 fixtures（不连任何外部服务）。
 */
export const dynamic = 'force-dynamic'

const CORE = (process.env.MX_API_URL || 'http://127.0.0.1:2333/api/v3').replace(/\/+$/, '')
const PROXY_ROOTS = new Set(['objects', 'comments'])
const PASS_HEADERS = ['content-type', 'cache-control', 'etag', 'last-modified']

async function proxyToCore(request, path) {
  const url = new URL(request.url)
  const target = `${CORE}/${path.join('/')}${url.search}`
  const init = {
    method: request.method,
    headers: { accept: request.headers.get('accept') || '*/*' },
    cache: 'no-store',
  }
  if (!['GET', 'HEAD'].includes(request.method)) {
    const type = request.headers.get('content-type') || 'application/json'
    init.headers['content-type'] = type
    init.body = await request.text()
  }
  let res
  try {
    res = await fetch(target, init)
  } catch {
    return NextResponse.json({ message: 'core 不可达', path }, { status: 502 })
  }
  const headers = new Headers()
  for (const key of PASS_HEADERS) {
    const value = res.headers.get(key)
    if (value) headers.set(key, value)
  }
  const body = Buffer.from(await res.arrayBuffer())
  return new NextResponse(body, { status: res.status, headers })
}

export async function GET(request, { params }) {
  const path = (await params).path || []
  if (!isLocalMock()) {
    if (!PROXY_ROOTS.has(path[0])) return NextResponse.json({ message: 'not found' }, { status: 404 })
    return proxyToCore(request, path)
  }
  if (path[0] === 'comments' && path[1] === 'ref') {
    const id = String(path[2] || '')
    const data = postComments[id] || []
    return NextResponse.json({ data, meta: { pagination: { total: data.length } } })
  }
  return NextResponse.json({ message: 'mock: 未实现的接口', path }, { status: 404 })
}

export async function POST(request, { params }) {
  const path = (await params).path || []
  if (!isLocalMock()) {
    if (!PROXY_ROOTS.has(path[0])) return NextResponse.json({ message: 'not found' }, { status: 404 })
    return proxyToCore(request, path)
  }
  if (path[0] === 'comments' && path[1] === 'guest') {
    const id = String(path[2] || '')
    let body = {}
    try {
      body = await request.json()
    } catch {}
    const item = {
      id: String(Date.now()),
      author: String(body.author || '').slice(0, 20),
      avatar: '/icon.png',
      text: String(body.text || '').slice(0, 500),
      created_at: new Date().toISOString(),
      is_owner_reply: false,
      replies: [],
    }
    if (!postComments[id]) postComments[id] = []
    postComments[id].unshift(item)
    return NextResponse.json({ data: item })
  }
  return NextResponse.json({ message: 'mock: 未实现的接口', path }, { status: 404 })
}
