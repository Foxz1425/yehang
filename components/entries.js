import Link from 'next/link'
import Reveal from './reveal'

/**
 * 文稿条目。日期与钟点在左栏（手机落到条目下方），标题在右。
 * 靠留白分开，不画线；入场是从左往右"写"出来的一道擦除。
 * v80：标签也归到左栏——它是元信息，不跟着正文走。
 */
export default function Entries({ items = [] }) {
  if (!items.length) {
    return <p className="empty">还没有字。</p>
  }

  return (
    <ul className="entries">
      {items.map((item, i) => (
        <Reveal as="li" key={item.id} delay={Math.min(i, 8) * 0.06} variant="wipe">
          <Link className="entry" href={item.href} data-post-id={item.id} prefetch={false}>
            <div className="entry__main">
              <h3 className="entry__title" {...(item.titleAttrs || {})}>
                {item.title}
              </h3>
              {item.lead ? (
                <p className="entry__lead" {...(item.leadAttrs || {})}>
                  {item.lead}
                </p>
              ) : null}
            </div>
            <div className="entry__when">
              <span>{item.day}</span>
              <span className="entry__hour">{item.hour}</span>
              <span>{`约 ${item.minutes} 分钟`}</span>
              {item.tags?.length ? (
                <span className="entry__tags">
                  {item.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </span>
              ) : null}
            </div>
          </Link>
        </Reveal>
      ))}
    </ul>
  )
}
