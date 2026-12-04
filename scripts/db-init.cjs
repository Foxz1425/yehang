#!/usr/bin/env node
/**
 * 建表：把 sql/init.sql 应用到 Mix Space core 所在的数据库。
 *
 * 只建夜航自己的 yehang_* 表，不碰 core 的表，也不写任何数据。
 * 连接参数与前台一致：PG_HOST / PG_PORT / PG_USER / PG_PASSWORD / PG_DATABASE。
 *
 * 用法：
 *   npm run db:init
 *   PG_PASSWORD=... PG_DATABASE=mx_core npm run db:init
 */
const fs = require('node:fs')
const path = require('node:path')
const { Client } = require('pg')

const SQL_FILE = path.join(__dirname, '..', 'sql', 'init.sql')

function env(name, fallback) {
  const value = process.env[name]
  return value && value.trim() ? value.trim() : fallback
}

async function main() {
  const password = env('PG_PASSWORD', '')
  if (!password) {
    console.error('缺 PG_PASSWORD。先把 Mix Space core 的数据库连接参数放进环境变量：')
    console.error('  PG_HOST=127.0.0.1 PG_PORT=5432 PG_USER=mx PG_PASSWORD=... PG_DATABASE=mx_core')
    process.exit(1)
  }

  const sql = fs.readFileSync(SQL_FILE, 'utf8')
  const client = new Client({
    host: env('PG_HOST', '127.0.0.1'),
    port: Number(env('PG_PORT', '5432')),
    user: env('PG_USER', 'mx'),
    password,
    database: env('PG_DATABASE', 'mx_core'),
  })

  await client.connect()
  try {
    await client.query(sql)
    const { rows } = await client.query(
      "select tablename from pg_tables where schemaname = 'public' and tablename like 'yehang_%' order by tablename"
    )
    console.log(`建表完成，共 ${rows.length} 张：`)
    for (const row of rows) console.log(`  - ${row.tablename}`)
    console.log('下一步：在 Mix Space 后台建 about / guestbook / says 三个页面（slug 固定）。')
  } finally {
    await client.end()
  }
}

main().catch((error) => {
  console.error(`建表失败：${error.message}`)
  if (error.code === 'ECONNREFUSED') console.error('数据库没开，或 PG_HOST / PG_PORT 不对。')
  if (error.code === '28P01') console.error('密码不对（PG_PASSWORD）。')
  if (error.code === '3D000') console.error('库不存在（PG_DATABASE）。先按 Mix Space 文档把 core 装起来。')
  process.exit(1)
})
