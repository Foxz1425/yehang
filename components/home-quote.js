'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { readLang } from '../lib/lang-pref'

/**
 * 首页那句：每次打开（刷新）换一条，不按秒轮播（v59 改）。
 * 具体是哪一条由服务端随机挑好传进来；这里只负责当前语言的显示。
 * 它不在词典里，所以自己认语言。
 *
 * v68：出处接在句子后面，同一行里顺下去——原来它在另起一行、还缩进着，
 * 手机上看着像两块东西（用户：「把这里的出自改到后面不然这么显示和怪异」）。
 */
export default function HomeQuote({ items = [], start = 0 }) {
  const [index] = useState(start)
  const [lang, setLang] = useState('zh')

  useEffect(() => {
    const read = () => setLang(readLang())
    read()
    window.addEventListener('yehang:lang', read)
    return () => window.removeEventListener('yehang:lang', read)
  }, [])

  if (!items.length) return null

  const pool = lang === 'zh' ? items : items.filter((i) => i.textLang?.[lang])
  const item = (pool.length ? pool : items)[index % (pool.length || items.length)]
  const text = (lang !== 'zh' && item.textLang?.[lang]) || item.text
  const by = (lang !== 'zh' && item.byLang?.[lang]) || item.by

  return (
    <div className="quote__rotor is-in" data-no-lang="">
      <blockquote className="quote__text">
        {text}
        <Link className="quote__by" href={item.href || '/says'} prefetch={false}>
          {by}
        </Link>
      </blockquote>
    </div>
  )
}
