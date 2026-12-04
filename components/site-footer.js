import LikeSite from './like-site'
import { likeCount } from '../lib/like-db'
import { LangDots } from './site-lang'

const LANGS = ['en', 'ja', 'ko']

/**
 * 页脚：站名、题记、导航、版权。
 *
 * 站名与句子全部来自 site.config.json（由 layout 传进来），这里不写死任何
 * 一个人的名字或一句话。四种语言各渲染一份中文 + data-t-*，语言层直接换。
 */
export default async function SiteFooter({
  author = '',
  names = {},
  note = {},
  tagline = {},
  icp = '',
  since = new Date().getFullYear(),
  items = [],
}) {
  // 人数先由服务端算出来画进 HTML——浏览器还没跑 JS、或 JS 挂了，数字也是对的
  let count = null
  try {
    count = await likeCount()
  } catch {}

  const year = new Date().getFullYear()
  const years = since && since < year ? `${since}–${year}` : String(year)
  const attrs = (value) => Object.fromEntries(LANGS.map((code) => [`data-t-${code}`, value?.[code] || '']))

  return (
    <footer className="foot">
      <div className="shell">
        {/* 上半：站名在左，题记在右，像一页书的书名页 */}
        <div className="foot__head">
          <div className="foot__id">
            <p className="foot__name" aria-hidden="true" {...attrs(names)}>
              {names.zh || ''}
            </p>
            {note.zh ? <p className="foot__sub" {...attrs(note)}>{note.zh}</p> : null}
          </div>
          {tagline.zh ? <p className="foot__credit" {...attrs(tagline)}>{tagline.zh}</p> : null}
        </div>

        {/* 导航一行，不许排成四列 */}
        <nav className="foot__nav" aria-label="页脚导航">
          {items.map((item) => (
            <a key={item.href} href={item.href}>
              {item.key === 'posts' ? '全部文稿' : item.key === 'about' ? '关于这个人' : item.label}
            </a>
          ))}
          <a href="/feed.xml">RSS 订阅</a>
        </nav>

        {/* 底下：版权一行，喜欢与语言放右边 */}
        <div className="foot__base">
          <p className="foot__copy">
            {`© ${years} ${author}`}
            {icp ? (
              <>
                <span className="foot__dot" aria-hidden="true">
                  ·
                </span>
                <a href="https://beian.miit.gov.cn/" rel="noreferrer noopener" target="_blank">
                  {icp}
                </a>
              </>
            ) : null}
          </p>
          <div className="foot__tail">
            <LikeSite initialCount={count} />
            <LangDots />
          </div>
        </div>
      </div>
    </footer>
  )
}
