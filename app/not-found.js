import Link from 'next/link'

export const metadata = {
  title: '找不到这一页',
}

export default function NotFound() {
  return (
    <section className="gone">
      <div className="shell">
        <h1 className="gone__title">这一页不在。</h1>
        <p className="gone__say">可能是文章被我删了，也可能链接写错了。回首页再看看。</p>
        <p className="gone__back">
          <Link className="btn" href="/">
            回首页
            <span className="btn__arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </p>
        <p className="gone__code">404</p>
      </div>
    </section>
  )
}
