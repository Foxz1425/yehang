'use client'

import { useEffect, useState } from 'react'

/**
 * 摄影信息卡（EXIF 展示）
 *
 * 在 data-exif 属性中读取 JSON 数据，解析并展示：
 * - 相机型号
 * - ISO / 光圈 / 快门
 * - 焦距 / 拍摄时间
 *
 * 只有包含 EXIF 数据的图片才会显示此卡。
 * 语言切换时更新日期格式。
 */

function getLangLocale(lang = 'zh') {
  const localeMap = {
    zh: 'zh-CN',
    en: 'en-US',
    ja: 'ja-JP',
    ko: 'ko-KR',
  }
  return localeMap[lang] || 'zh-CN'
}

export default function ExifPanel() {
  const [exifData, setExifData] = useState({})
  const [activeImg, setActiveImg] = useState(null)
  const [lang, setLang] = useState('zh')

  // 监听语言切换
  useEffect(() => {
    const handleLangChange = () => {
      const newLang = localStorage.getItem('yehang:lang') || 'zh'
      setLang(newLang)
    }

    window.addEventListener('yehang:lang', handleLangChange)
    return () => window.removeEventListener('yehang:lang', handleLangChange)
  }, [])

  useEffect(() => {
    const handleImgClick = (e) => {
      const img = e.target.closest('img[data-exif]')
      if (!img) return

      try {
        const exif = JSON.parse(img.getAttribute('data-exif') || '{}')
        if (Object.keys(exif).length > 0) {
          setActiveImg(img)
          setExifData(exif)
        }
      } catch {
        // Invalid JSON, ignore
      }
    }

    // 委托监听所有图片
    document.addEventListener('click', handleImgClick)
    return () => document.removeEventListener('click', handleImgClick)
  }, [])

  if (!activeImg || Object.keys(exifData).length === 0) return null

  const {
    camera,
    iso,
    aperture,
    shutter,
    focal_length,
    exposure_time,
    date_taken,
  } = exifData

  const locale = getLangLocale(lang)
  const formattedDate = date_taken
    ? new Date(date_taken).toLocaleString(locale, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

  return (
    <div className="exif-panel" role="complementary" aria-label="摄影信息">
      {camera && (
        <div className="exif-item">
          <span className="exif-label">相机</span>
          <span className="exif-value">{camera}</span>
        </div>
      )}

      <div className="exif-row">
        {iso && (
          <div className="exif-item">
            <span className="exif-label">ISO</span>
            <span className="exif-value">{iso}</span>
          </div>
        )}

        {aperture && (
          <div className="exif-item">
            <span className="exif-label">光圈</span>
            <span className="exif-value">{aperture}</span>
          </div>
        )}

        {(shutter || exposure_time) && (
          <div className="exif-item">
            <span className="exif-label">快门</span>
            <span className="exif-value">{shutter || exposure_time}</span>
          </div>
        )}
      </div>

      {focal_length && (
        <div className="exif-item">
          <span className="exif-label">焦距</span>
          <span className="exif-value">{focal_length}</span>
        </div>
      )}

      {formattedDate && (
        <div className="exif-item">
          <span className="exif-label">时间</span>
          <span className="exif-value">{formattedDate}</span>
        </div>
      )}
    </div>
  )
}
