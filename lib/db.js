import { readFileSync } from 'node:fs'
import { getMockPool, isLocalMock } from './local/mock-db'

/**
 * 一个连接池，全站共用（AI 表、留言、一言都走它）。
 * 凭据优先取进程环境变量，其次 /srv/mx/core/.env——跟 mx-core 用同一个库、同一个 mx 用户。
 */

let poolPromise = null

function readCoreEnv() {
  try {
    const text = readFileSync('/srv/mx/core/.env', 'utf8')
    const out = {}
    for (const line of text.split('\n')) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
      if (m) out[m[1]] = m[2].trim()
    }
    return out
  } catch {
    return {}
  }
}

export async function getPool() {
  // 本地研发：数据来自 mock/fixtures.js，不读 /srv/mx/core/.env，也不连库。
  if (isLocalMock()) return getMockPool()
  if (poolPromise) return poolPromise
  poolPromise = (async () => {
    const fileEnv = readCoreEnv()
    const pick = (key, fallback) => process.env[key] || fileEnv[key] || fallback
    const password = pick('PG_PASSWORD', '')
    if (!password) return null
    const { default: pg } = await import('pg')
    return new pg.Pool({
      host: pick('PG_HOST', '127.0.0.1'),
      port: Number(pick('PG_PORT', '5432')),
      user: pick('PG_USER', 'mx'),
      password,
      database: pick('PG_DATABASE', 'mx_core'),
      max: 3,
      idleTimeoutMillis: 10000,
    })
  })()
  return poolPromise
}
