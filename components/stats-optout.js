'use client'

import { useEffect, useState } from 'react'
import { readLang } from '../lib/lang-pref'

/**
 * 「这台浏览器不计入统计」开关。
 * 只写 localStorage['umami.disabled']；Umami 每次上报前都会看这个键。
 * 不按 IP、不按账号，换设备要各自设一次。
 */

const LABELS = {
  zh: {
    reading: '正在读取…',
    on: '现在：这台浏览器会计入统计',
    off: '现在：这台浏览器不计入统计',
    disable: '这台浏览器不计入统计',
    enable: '恢复计入统计',
  },
  en: {
    reading: 'Reading…',
    on: 'Now: this browser is counted',
    off: 'Now: this browser is not counted',
    disable: "Don't count this browser",
    enable: 'Count this browser again',
  },
  ja: {
    reading: '読み込み中…',
    on: '現在：このブラウザは計測されます',
    off: '現在：このブラウザは計測されません',
    disable: 'このブラウザを計測しない',
    enable: '計測に戻す',
  },
  ko: {
    reading: '읽는 중…',
    on: '현재: 이 브라우저는 집계됩니다',
    off: '현재: 이 브라우저는 집계되지 않습니다',
    disable: '이 브라우저 집계하지 않기',
    enable: '다시 집계하기',
  },
}

export default function StatsOptout() {
  const [lang, setLang] = useState('zh')
  const [off, setOff] = useState(null)

  useEffect(() => {
    setLang(readLang())
    try {
      setOff(window.localStorage.getItem('umami.disabled') === '1')
    } catch {
      setOff(false)
    }
    const onLang = () => setLang(readLang())
    window.addEventListener('yehang:lang', onLang)
    return () => window.removeEventListener('yehang:lang', onLang)
  }, [])

  function toggle() {
    try {
      if (off) window.localStorage.removeItem('umami.disabled')
      else window.localStorage.setItem('umami.disabled', '1')
    } catch {
      /* 存不了就只影响这一次点击，不谎报成功 */
      return
    }
    window.location.reload()
  }

  const t = LABELS[lang] || LABELS.zh

  return (
    <div className="stats-optout" data-no-lang="true">
      <p className="stats-optout__state">{off == null ? t.reading : off ? t.off : t.on}</p>
      <button className="btn" type="button" onClick={toggle} disabled={off == null}>
        {off ? t.enable : t.disable}
      </button>
    </div>
  )
}
