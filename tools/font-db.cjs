/**
 * 从 Mix Space 的 PostgreSQL 里收集「前台真的会显示的字」。
 *
 * 字体子集构建和缺字检查共用这一份查询。只读：不写库、不改 core 的表。
 * 连接参数与前台一致：PG_HOST / PG_PORT / PG_USER / PG_PASSWORD / PG_DATABASE。
 */
const { Client } = require('pg')

function env(name, fallback) {
  const value = process.env[name]
  return value && value.trim() ? value.trim() : fallback
}

const QUERIES = [
  {
    name: 'posts',
    sql: `select coalesce(title, '') || E'\\n' || coalesce(summary, '') || E'\\n' || coalesce(text, '') as t
            from posts
           where coalesce(is_published, true) = true`,
  },
  {
    name: 'pages',
    sql: `select coalesce(title, '') || E'\\n' || coalesce(text, '') as t from pages`,
  },
  { name: 'says', sql: `select coalesce(text, '') as t from says` },
  {
    name: 'comments',
    sql: `select coalesce(text, '') as t from comments where coalesce(is_deleted, false) = false`,
  },
  {
    name: 'ai_translations',
    sql: `select coalesce(title, '') || E'\\n' || coalesce(summary, '') || E'\\n' || coalesce(text, '') as t
            from ai_translations`,
  },
  {
    name: 'ai_summaries',
    sql: `select coalesce(summary, '') as t from ai_summaries`,
  },
  {
    name: 'post_quote_i18n',
    sql: `select coalesce(translation, '') as t from yehang_post_quote_i18n`,
  },
]

async function collectDbText() {
  const password = env('PG_PASSWORD', '')
  if (!password) {
    throw new Error(
      '缺 PG_PASSWORD。--from-db 需要连 Mix Space 的数据库：' +
        'PG_HOST / PG_PORT / PG_USER / PG_PASSWORD / PG_DATABASE'
    )
  }

  const client = new Client({
    host: env('PG_HOST', '127.0.0.1'),
    port: Number(env('PG_PORT', '5432')),
    user: env('PG_USER', 'mx'),
    password,
    database: env('PG_DATABASE', 'mx_core'),
  })

  await client.connect()
  const parts = []
  try {
    for (const { name, sql } of QUERIES) {
      try {
        const { rows } = await client.query(sql)
        for (const row of rows) if (row.t) parts.push(String(row.t))
        console.log(`  数据库 ${name}: ${rows.length} 行`)
      } catch (error) {
        // 老版本 core 可能没有某张表（比如 says / ai_summaries）：跳过，不挡构建。
        console.warn(`  数据库 ${name}: 跳过（${error.message}）`)
      }
    }
  } finally {
    await client.end()
  }
  return parts.join('\n')
}

module.exports = { collectDbText }
