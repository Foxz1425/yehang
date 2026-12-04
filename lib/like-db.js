import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { getPool } from './db'

/**
 * 页脚「喜欢本站」的人数（v71 起），v97 换成一票一台浏览器。
 *
 * 老做法是「一人一票按 IP」——同一个 Wi-Fi、同一个代理出口出来的所有人会被算成一个人，
 * 朋友在同一个网里点，数字一动不动（看着就像统计坏了）。现在：
 *   - 每台浏览器在 localStorage 里存一个随机 id，只存它的哈希（盐由站点自己保管）；
 *   - 判「这台浏览器按过没有」看这个 id，同 IP 的两台机器各算一票；
 *   - IP 只留哈希备查，不再当主键（换网/换 Wi-Fi 也不至于投票翻倍或吞票）。
 * v72 那条按 IP 记下的老票没有 id：同 IP 的第一台浏览器进门时把它认下来，不丢、也不重复。
 *
 * 盐的取法（按顺序）：
 *   1. 环境变量 YEHANG_LIKE_SALT；
 *   2. YEHANG_LIKE_SALT_FILE 指向的文件（默认 <工作目录>/data/like-salt）；
 *   3. 都没有就生成一份写到 data/like-salt（首次运行自动完成，换机器时请连同数据库一起备份）。
 */

const SALT_FILE = process.env.YEHANG_LIKE_SALT_FILE || path.join(process.cwd(), 'data', 'like-salt')
let salt = ''

function getSalt() {
  if (salt) return salt
  if (process.env.YEHANG_LIKE_SALT) {
    salt = process.env.YEHANG_LIKE_SALT.trim()
    if (salt) return salt
  }
  try {
    salt = readFileSync(SALT_FILE, 'utf8').trim()
  } catch {
    salt = ''
  }
  if (!salt) {
    salt = randomBytes(32).toString('hex')
    try {
      mkdirSync(path.dirname(SALT_FILE), { recursive: true })
      writeFileSync(SALT_FILE, `${salt}\n`, { mode: 0o600 })
    } catch {
      // 工作目录只读时退化成进程内随机盐：点赞仍能用，但重启后旧票会被当成新访客。
      // 生产部署请设 YEHANG_LIKE_SALT，或保证 data/ 可写。
    }
  }
  return salt
}

/** 老算法，别改：v71–v96 存进库的那些 ip_hash 是照它算的 */
function hashIp(ip) {
  return createHash('sha256').update(`${getSalt()}:${ip}`).digest('hex')
}

function hashVisitor(visitor) {
  return createHash('sha256').update(`${getSalt()}:v:${visitor}`).digest('hex')
}

/** 还没拿到新前端的老页面（不带 id）也记一条，按 IP 兜底，别让人白按 */
function ipVoteKey(ipHash) {
  return `ip:${ipHash}`
}

/** 只收规规矩矩的随机 id，别的东西一律当没有 */
export function cleanVisitor(raw) {
  if (typeof raw !== 'string') return ''
  const s = raw.trim().toLowerCase()
  return /^[a-z0-9-]{8,64}$/.test(s) ? s : ''
}

function voteKey(ip, visitor) {
  const v = cleanVisitor(visitor)
  return v ? hashVisitor(v) : ipVoteKey(hashIp(ip))
}

/**
 * 老票认领：v72 留下的行 visitor_hash 是空的（或者被老页面记成 ip:…），
 * 同一个 IP 的第一台浏览器进来时，把这行归到它名下——人数不变，这个人也不会再投一次。
 */
async function adopt(pool, ipHashValue, key) {
  try {
    const { rowCount } = await pool.query(
      `update yehang_like set visitor_hash = $1
        where id = (
          select id from yehang_like
           where ip_hash = $2 and (visitor_hash is null or visitor_hash = $3)
           order by id
           limit 1
        )`,
      [key, ipHashValue, ipVoteKey(ipHashValue)]
    )
    return (rowCount || 0) > 0
  } catch {
    /* 并发时可能撞唯一索引，认不下就算了 */
    return false
  }
}

/** 一共有几个人按过；这台浏览器按过没有 */
export async function likeState(ip, visitor) {
  const pool = await getPool()
  if (!pool) return { count: 0, liked: false }

  const ipHashValue = hashIp(ip)
  const key = voteKey(ip, visitor)

  const read = async () => {
    const { rows } = await pool.query(
      `select count(*)::int as count,
              coalesce(bool_or(visitor_hash = $1), false) as liked
         from yehang_like`,
      [key]
    )
    return { count: rows[0]?.count || 0, liked: Boolean(rows[0]?.liked) }
  }

  let state = await read()
  if (!state.liked && (await adopt(pool, ipHashValue, key))) {
    state = await read()
  }
  return state
}

/** 记一次（这台浏览器再按不算），返回记完之后的人数 */
export async function addLike(ip, visitor) {
  const pool = await getPool()
  if (!pool) throw new Error('db pool unavailable')

  const state = await likeState(ip, visitor)
  if (state.liked) return state

  await pool.query(
    'insert into yehang_like (ip_hash, visitor_hash) values ($1, $2) on conflict do nothing',
    [hashIp(ip), voteKey(ip, visitor)]
  )
  return likeState(ip, visitor)
}

/** 只问人数，不管是谁（页脚先由服务端把数字画进 HTML，浏览器还没跑 JS 时也不会先闪一个 0） */
export async function likeCount() {
  const pool = await getPool()
  if (!pool) return null
  const { rows } = await pool.query('select count(*)::int as count from yehang_like')
  return rows[0]?.count ?? 0
}
