import PageHead from '../../components/page-head'
import { notFound } from 'next/navigation'
import { isOn } from '../../lib/site-config'
import LinkForm from '../../components/link-form'
import FriendMap from '../../components/friend-map'
import { getAsk, getOwn } from '../../lib/links'
import { getLinks } from '../../lib/api'

export const dynamic = 'force-dynamic'

export const metadata = { title: '友链' }

export default async function LinksPage() {
  if (!isOn('links')) notFound()
  // 名单在后台「友链」里加，加完刷新就有；这里每次现读，不缓存。
  const links = await getLinks()
  const own = getOwn()
  const ask = getAsk()

  return (
    <>
      <PageHead title="友链" lead="互相看着的站。转一圈看看，想换就往下填一份。" />

      <section className="section">
        <div className="shell">
          <div className="links__head">
            <h2 className="links__heading">这里</h2>
            {links.length ? <p className="links__count">{`${links.length + 1} 颗`}</p> : null}
          </div>

          {links.length ? (
            <FriendMap items={links} center={own} />
          ) : (
            <p className="links__empty">还没有朋友。想换的话，往下填一份。</p>
          )}

          <div className="links__apply">
            <h2 className="links__heading">申请友链</h2>
            <ul className="links__rules">
              {ask.rules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
            <LinkForm own={own} />
          </div>
        </div>
      </section>
    </>
  )
}
