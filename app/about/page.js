import Link from 'next/link'
import { getOwner } from '../../lib/api'
import { getPostStats } from '../../lib/post-index'
import { getPage, getPageTranslations } from '../../lib/page-db'
import { markdownToHtml } from '../../lib/markdown'
import PageHead from '../../components/page-head'
import Reveal from '../../components/reveal'
import { getSiteConfig, pickLang } from '../../lib/site-config'

// 后台改完要马上能看到，所以这些页面不预渲染、每次请求都取最新数据
export const dynamic = 'force-dynamic'

export const metadata = {
  title: '关于我',
}

// 后台「页面」里没建 about 时用的一句中性文案，保证换台机器也能看
const FALLBACK = '这里还空着。'

export default async function AboutPage() {
  const cfg = getSiteConfig()
  let owner = { name: '', displayName: '', introduce: '', avatar: '', mail: '' }
  let stats = { postCount: 0, charCount: 0, complete: false }
  let page = null
  let pageTr = {}
  try {
    const [o, s, p] = await Promise.all([getOwner(), getPostStats(), getPage('about')])
    owner = o
    stats = s
    page = p
    // 译文按页面自己的 id 取；页面还没建的时候就没有译文，直接显示中文
    if (p?.id) pageTr = (await getPageTranslations(p.id)) || {}
  } catch {}

  // 署名、头像、联系邮箱：后台有就用后台的，没有就用配置里的
  const who = owner.name || owner.displayName || cfg.author?.name || ''
  const introduce = (owner.introduce || '').trim() || pickLang(cfg.author?.intro) || ''
  const avatar = owner.avatar || cfg.author?.avatar || ''
  const contactEmail = cfg.author?.email || process.env.YEHANG_CONTACT_EMAIL || ''
  const body = (page?.text || '').trim() || FALLBACK
  // 中文原文一版；有译文的语言再各一版，语言层按 data-lang-body 切
  const bodies = [['zh', markdownToHtml(body)]]
  for (const code of ['ja', 'ko', 'en']) {
    const t = String(pageTr[code] || '').trim()
    if (t) bodies.push([code, markdownToHtml(t)])
  }

  // 篇数/字数来自文章索引的聚合查询，不再取前 50 篇正文来数。
  // 索引降级时明说「未取全」，不把 50 篇当成总数。
  const wrote = `${stats.postCount.toLocaleString('zh-CN')} 篇 · ${stats.charCount.toLocaleString('zh-CN')} 字${
    stats.complete ? '' : '（索引暂时不可用，未取全）'
  }`

  return (
    <section className="page">
      <PageHead title="关于我" lead={introduce || '夜里写的，都放这儿。'} />

      <div className="shell page__split">
        <Reveal className="page__aside">
          <dl className="page__facts">
            {avatar ? (
              <div>
                <dt>头像</dt>
                <dd>
                  <img className="page__avatar" src={avatar} alt={who || '头像'} width="64" height="64" />
                </dd>
              </div>
            ) : null}
            <div>
              <dt>谁在写</dt>
              <dd>{who || '——'}</dd>
            </div>
            <div>
              <dt>写了多少</dt>
              <dd>{wrote}</dd>
            </div>
            {contactEmail ? (
              <div>
                <dt>联系</dt>
                <dd>
                  <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
                </dd>
              </div>
            ) : null}
          </dl>
        </Reveal>

        <Reveal className="page__body" delay={0.08}>
          {/* 正文来自后台的「页面 · about」，改字不用发版；译文在 ai_translations（ref_type=page） */}
          {bodies.map(([code, html]) => (
            <div
              key={code}
              className="page__prose"
              data-lang-body={code}
              hidden={code !== 'zh'}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ))}

          {who ? <p className="page__sign">—— {who}</p> : null}
        </Reveal>

        {/* 回首页放在整页最末：手机上资料卡在正文后面，它得跟在卡后面 */}
        <Link className="page__back" href="/">
          ← 回首页
        </Link>
      </div>
    </section>
  )
}
