import { getMockPool, isLocalMock } from './local/mock-db'

/**
 * 一个连接池，全站共用（AI 表、留言、一言都走它）。
 * 只认进程环境变量里的 PG_*；没有密码就不连库，页面自动退回「没有后台数据」的状态。
 * 模板不读取任何站点私有目录，也不假设 core 装在哪。
 */

let poolPromise = null

export async function getPool() {
  // demo：数据来自 mock/fixtures.js，不连库。
  if (isLocalMock()) return getMockPool()
  if (poolPromise) return poolPromise
  poolPromise = (async () => {
    const pick = (key, fallback) => process.env[key] || fallback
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
