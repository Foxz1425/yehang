'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * 轻量图片查看器（Lightbox）。
 * 点击文章内的图片打开全屏查看，支持键盘导航与触屏滑动。
 *
 * 功能：
 * - 点击图片放大到接近屏幕大小（最大 90vw × 90vh）
 * - 上/下键或左右键切换组图
 * - Escape 关闭
 * - 触屏左右滑动切换
 * - 防止背景溢出
 * - reduced-motion 尊重
 */

export default function ImageViewer() {
  const [open, setOpen] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [images, setImages] = useState([])
  const touchStartX = useRef(0)
  const touchStartY = useRef(0)
  const isZoomed = useRef(false)

  // 收集页面内的所有图片
  const initViewer = useCallback(() => {
    const imgs = Array.from(document.querySelectorAll('.post__body:not([hidden]) img')).map(
      (img) => ({
        src: img.src,
        alt: img.alt || '图片',
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
      })
    )
    setImages(imgs)
  }, [])

  // 页面加载后初始化
  useEffect(() => {
    initViewer()
    // 语言切换时重新收集
    const handleLangChange = () => initViewer()
    window.addEventListener('yehang:lang', handleLangChange)
    return () => window.removeEventListener('yehang:lang', handleLangChange)
  }, [initViewer])

  // 给所有图片添加点击监听
  useEffect(() => {
    const handleImgClick = (e) => {
      const img = e.target.closest('.post__body:not([hidden]) img')
      if (!img) return
      const idx = images.findIndex((im) => im.src === img.src)
      if (idx !== -1) {
        setCurrentIndex(idx)
        setOpen(true)
        document.body.style.overflow = 'hidden'
      }
    }

    const imgs = document.querySelectorAll('.post__body:not([hidden]) img')
    imgs.forEach((img) => img.addEventListener('click', handleImgClick))
    return () => {
      imgs.forEach((img) => img.removeEventListener('click', handleImgClick))
    }
  }, [images])

  // 键盘导航
  useEffect(() => {
    if (!open) return

    const handleKeydown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        document.body.style.overflow = ''
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        setCurrentIndex((i) => (i - 1 + images.length) % images.length)
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        setCurrentIndex((i) => (i + 1) % images.length)
      }
    }

    window.addEventListener('keydown', handleKeydown)
    return () => window.removeEventListener('keydown', handleKeydown)
  }, [open, images.length])

  // 触屏滑动
  const handleTouchStart = (e) => {
    if (!open || images.length <= 1) return
    touchStartX.current = e.touches[0].clientX
    touchStartY.current = e.touches[0].clientY
  }

  const handleTouchEnd = (e) => {
    if (!open || images.length <= 1) return
    const deltaX = e.changedTouches[0].clientX - touchStartX.current
    const deltaY = e.changedTouches[0].clientY - touchStartY.current
    // 水平滑动 > 50px，纵向差异小
    if (Math.abs(deltaX) > 50 && Math.abs(deltaY) < 30) {
      if (deltaX > 0) {
        setCurrentIndex((i) => (i - 1 + images.length) % images.length)
      } else {
        setCurrentIndex((i) => (i + 1) % images.length)
      }
    }
  }

  if (!open || images.length === 0) return null

  const current = images[currentIndex]

  return (
    <div
      className="image-viewer"
      onClick={() => {
        setOpen(false)
        document.body.style.overflow = ''
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      role="dialog"
      aria-label="图片查看"
    >
      {/* 背景蒙层 */}
      <div className="image-viewer__backdrop" aria-hidden="true" />

      {/* 图片容器 */}
      <div
        className="image-viewer__container"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={current.src}
          alt={current.alt}
          className="image-viewer__image"
          decoding="async"
        />
      </div>

      {/* 关闭按钮 */}
      <button
        className="image-viewer__close"
        onClick={() => {
          setOpen(false)
          document.body.style.overflow = ''
        }}
        aria-label="关闭"
        type="button"
      >
        <svg
          viewBox="0 0 24 24"
          width="28"
          height="28"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>

      {/* 计数与导航 */}
      {images.length > 1 && (
        <>
          <div className="image-viewer__counter">
            {currentIndex + 1} / {images.length}
          </div>

          <button
            className="image-viewer__prev"
            onClick={(e) => {
              e.stopPropagation()
              setCurrentIndex((i) => (i - 1 + images.length) % images.length)
            }}
            aria-label="上一张"
            type="button"
          >
            ‹
          </button>

          <button
            className="image-viewer__next"
            onClick={(e) => {
              e.stopPropagation()
              setCurrentIndex((i) => (i + 1) % images.length)
            }}
            aria-label="下一张"
            type="button"
          >
            ›
          </button>
        </>
      )}
    </div>
  )
}
