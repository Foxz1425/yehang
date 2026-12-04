import PageHead from '../../components/page-head'
import { notFound } from 'next/navigation'
import { isOn } from '../../lib/site-config'
import MemoBoard from '../../components/memo-board'
import { listMemo } from '../../lib/memo-db'

export const dynamic = 'force-dynamic'

export const metadata = { title: '留言' }

export default async function MemoPage() {
  if (!isOn('memo')) notFound()
  let initial = []
  try {
    initial = await listMemo()
  } catch {}

  return (
    <>
      <PageHead title="留言" lead="不用注册，写一句就走。邮箱只用来认人，不会公开。" />

      <section className="section">
        <div className="shell memo-wrap">
          <MemoBoard initial={initial} />
        </div>
      </section>
    </>
  )
}
