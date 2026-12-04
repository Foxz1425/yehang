'use client'

/**
 * 友链星图（v94）：夜航是一颗线稿地球，朋友是停在轨道上的恒星。
 * 位置是算出来的（椭圆 + 角度），服务端和客户端一致；航线要等地球的真实像素，
 * 挂载后量一次再画——所以 SSR 先不画航线，不会 hydration mismatch。
 *
 * 动的东西只有四样，全走 transform / opacity：
 *   · 地球的经线在慢慢转（scaleX）
 *   · 指针靠近时整片图往那边让一点
 *   · 停在哪颗星上，那条航线才亮，一颗光从地球飞过去
 *   · 星星亮起来（滚动到图里那一次入场）
 * 名字写在轨道外面：桌面在左右两侧，窄屏在星的上/下方；
 * 线到点就停，不穿字。
 */
import { useEffect, useRef, useState } from 'react'

// 轨道：横向 30%、纵向 34% 的椭圆。星星只落在左右两侧，正上正下留空。
const RX = 30
const RY = 34

// 每一侧几颗，按这组角度铺开（0 = 水平，负 = 偏上）。
const ANGLES = {
  1: [0],
  2: [-34, 34],
  3: [-46, 0, 46],
  4: [-50, -17, 17, 50],
}

function spread(count) {
  if (ANGLES[count]) return ANGLES[count]
  if (count <= 0) return []
  return Array.from({ length: count }, (_, i) => -50 + (i / (count - 1)) * 100)
}

function seat(deg, side) {
  const rad = (deg * Math.PI) / 180
  return { x: 50 + Math.cos(rad) * RX, y: 50 + Math.sin(rad) * RY, side }
}

function seatsFor(count) {
  const right = Math.ceil(count / 2)
  const left = count - right
  const seats = []
  spread(right).forEach((deg) => seats.push(seat(deg, 'right')))
  // 左边照右边镜像：x 翻过去，y 不变（180° − 角度）
  spread(left).forEach((deg) => seats.push(seat(180 - deg, 'left')))
  return seats
}

function bare(url) {
  return String(url || '').replace(/^https?:\/\//, '').replace(/\/$/, '')
}

// 窄屏的名字在星的上方还是下方：朝外，别压着地球。
function vertical(y) {
  if (Math.abs(y - 50) < 0.6) return 'is-level'
  return y < 50 ? 'is-up' : 'is-down'
}

// 远处几粒星：只放在上下两条边，左右是名字，不抢。
const SPECKS = [
  [6.5, 8, 1.6, 0.24],
  [17, 4.5, 1.1, 0.16],
  [29.5, 10.5, 1.4, 0.2],
  [46, 5.5, 1, 0.13],
  [63, 9, 1.5, 0.21],
  [77, 4, 1.1, 0.15],
  [91, 10, 1.7, 0.24],
  [9, 92, 1.4, 0.2],
  [24.5, 95.5, 1.1, 0.15],
  [41, 90.5, 1.5, 0.22],
  [58, 94, 1, 0.13],
  [74, 90, 1.6, 0.24],
  [89.5, 95, 1.2, 0.17],
]

export default function FriendMap({ items = [], center }) {
  const seats = seatsFor(items.length)
  const mapRef = useRef(null)
  const globeRef = useRef(null)
  const [geom, setGeom] = useState({ w: 0, h: 0 })
  const [routes, setRoutes] = useState([])
  const [armed, setArmed] = useState(false)
  const [inView, setInView] = useState(false)
  const [active, setActive] = useState(-1)

  // 航线：从地球边缘起飞，微微外弓，落在星的圆点上。
  useEffect(() => {
    const map = mapRef.current
    const globe = globeRef.current
    if (!map || !globe) return undefined

    let frame = 0
    const measure = () => {
      frame = 0
      const box = map.getBoundingClientRect()
      const ball = globe.getBoundingClientRect()
      if (!box.width || !box.height || !ball.width) return

      const cx = box.width / 2
      const cy = box.height / 2
      const radius = ball.width / 2 + 1
      const next = seats.map((s) => {
        const ex = (s.x / 100) * box.width
        const ey = (s.y / 100) * box.height
        const angle = Math.atan2(ey - cy, ex - cx)
        const sx = cx + Math.cos(angle) * radius
        const sy = cy + Math.sin(angle) * radius
        const dx = ex - sx
        const dy = ey - sy
        const len = Math.hypot(dx, dy) || 1
        // 控制点往「远离地球」的一侧让出去一点：像航线，不像绳子。
        let nx = -dy / len
        let ny = dx / len
        if (nx * (ex - cx) + ny * (ey - cy) < 0) {
          nx = -nx
          ny = -ny
        }
        const bow = Math.min(len * 0.09, 20)
        const qx = (sx + ex) / 2 + nx * bow
        const qy = (sy + ey) / 2 + ny * bow
        return `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`
      })

      setGeom((prev) =>
        prev.w === Math.round(box.width) && prev.h === Math.round(box.height)
          ? prev
          : { w: box.width, h: box.height }
      )
      setRoutes((prev) =>
        prev.length === next.length && prev.every((d, i) => d === next[i]) ? prev : next
      )
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }

    schedule()
    const ro = new ResizeObserver(schedule)
    ro.observe(map)
    window.addEventListener('resize', schedule)

    return () => {
      if (frame) cancelAnimationFrame(frame)
      ro.disconnect()
      window.removeEventListener('resize', schedule)
    }
    // seats 只随条数变；条数在 items.length 里。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length])

  // 入场：图在首屏里就等载入那张纸退干净（别在纸底下跑完），在下面才等滚到。
  useEffect(() => {
    const map = mapRef.current
    if (!map) return undefined

    let alive = true
    let waitTimer = 0
    let onUnveil = null
    const show = () => {
      if (alive) setInView(true)
    }

    setArmed(true)
    const box = map.getBoundingClientRect()
    const here = box.top < window.innerHeight * 0.9 && box.bottom > 0

    if (here) {
      if (window.__yehangUnveiled) {
        waitTimer = window.setTimeout(show, 120)
      } else {
        onUnveil = () => {
          window.removeEventListener('yehang:unveil', onUnveil)
          waitTimer = window.setTimeout(show, 120)
        }
        window.addEventListener('yehang:unveil', onUnveil)
        // 万一事件没来（客户端切页、减少动态），也别一直藏着。
        waitTimer = window.setTimeout(show, 2400)
      }
      return () => {
        alive = false
        window.clearTimeout(waitTimer)
        if (onUnveil) window.removeEventListener('yehang:unveil', onUnveil)
      }
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        show()
        io.disconnect()
      },
      { threshold: 0.18 }
    )
    io.observe(map)

    return () => {
      alive = false
      io.disconnect()
    }
  }, [])

  // 指针靠近：整片星图往那边让 5px，远处那几粒星反着让 9px。停住就停。
  useEffect(() => {
    const map = mapRef.current
    if (!map) return undefined
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)')
    if (calm.matches || !fine.matches) return undefined

    let tx = 0
    let ty = 0
    let x = 0
    let y = 0
    let raf = 0

    const tick = () => {
      x += (tx - x) * 0.09
      y += (ty - y) * 0.09
      map.style.setProperty('--px', x.toFixed(3))
      map.style.setProperty('--py', y.toFixed(3))
      if (Math.abs(tx - x) > 0.001 || Math.abs(ty - y) > 0.001) {
        raf = requestAnimationFrame(tick)
      } else {
        raf = 0
        x = tx
        y = ty
        map.style.setProperty('--px', x.toFixed(3))
        map.style.setProperty('--py', y.toFixed(3))
      }
    }
    const push = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }
    const onMove = (event) => {
      const box = map.getBoundingClientRect()
      if (!box.width || !box.height) return
      tx = Math.max(-1, Math.min(1, ((event.clientX - box.left) / box.width) * 2 - 1))
      ty = Math.max(-1, Math.min(1, ((event.clientY - box.top) / box.height) * 2 - 1))
      push()
    }
    const onLeave = () => {
      tx = 0
      ty = 0
      push()
    }

    map.addEventListener('pointermove', onMove)
    map.addEventListener('pointerleave', onLeave)

    return () => {
      if (raf) cancelAnimationFrame(raf)
      map.removeEventListener('pointermove', onMove)
      map.removeEventListener('pointerleave', onLeave)
      map.style.removeProperty('--px')
      map.style.removeProperty('--py')
    }
  }, [])

  const self = center || { title: '本站', url: '/' }
  const dense = items.length > 6

  return (
    <div
      className={`fmap${armed ? ' is-armed' : ''}${inView ? ' is-in' : ''}${
        active >= 0 ? ' has-active' : ''
      }${dense ? ' fmap--dense' : ''}`}
      ref={mapRef}
      onPointerLeave={() => setActive(-1)}
    >
      <div className="fmap__sky" aria-hidden="true">
        {SPECKS.map(([x, y, r, o], i) => (
          <i
            key={i}
            style={{ left: `${x}%`, top: `${y}%`, width: `${r}px`, height: `${r}px`, '--o': o }}
          />
        ))}
      </div>

      <div className="fmap__scene">
        <svg
          className="fmap__space"
          viewBox={`0 0 ${geom.w || 100} ${geom.h || 100}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <ellipse
            className="fmap__orbit"
            cx={(geom.w || 100) / 2}
            cy={(geom.h || 100) / 2}
            rx={((geom.w || 100) * RX) / 100}
            ry={((geom.h || 100) * RY) / 100}
            vectorEffect="non-scaling-stroke"
          />
          {routes.map((d, i) => (
            <path
              key={`route-${i}`}
              className={`fmap__route${active === i ? ' is-active' : ''}`}
              d={d}
              style={{ '--i': i }}
            />
          ))}
        </svg>

        <a className="fmap__self" href={self.url} rel="me" ref={globeRef}>
          <svg className="fmap__globesvg" viewBox="0 0 220 220" aria-hidden="true">
            <g className="fmap__earth" transform="rotate(-18 110 110)">
              <circle className="fmap__rim" cx="110" cy="110" r="110" />
              <ellipse className="fmap__lat" cx="110" cy="110" rx="110" ry="30" />
              <ellipse className="fmap__lat" cx="110" cy="66" rx="94" ry="19" />
              <ellipse className="fmap__lat" cx="110" cy="154" rx="94" ry="19" />
              <ellipse className="fmap__meridian fmap__meridian--still" cx="110" cy="110" rx="50" ry="110" />
              <ellipse className="fmap__meridian" cx="110" cy="110" rx="96" ry="110" />
              <ellipse className="fmap__meridian fmap__meridian--b" cx="110" cy="110" rx="96" ry="110" />
              <line className="fmap__axis" x1="110" y1="-4" x2="110" y2="224" />
            </g>
            <g className="fmap__here">
              <circle className="fmap__herering" cx="78" cy="143" r="16" />
              <circle className="fmap__heredot" cx="78" cy="143" r="6.5" />
            </g>
          </svg>
          <span className="fmap__selflabel">
            <span className="fmap__selftitle">{self.title}</span>
            <span className="fmap__selfurl">{bare(self.url)}</span>
          </span>
        </a>

        {items.map((item, i) => {
          const point = seats[i]
          return (
            <a
              className={`fmap__node fmap__node--${point.side} ${vertical(point.y)}${
                active === i ? ' is-active' : ''
              }`}
              key={item.url}
              href={item.url}
              style={{ left: `${point.x}%`, top: `${point.y}%`, '--i': i }}
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive((cur) => (cur === i ? -1 : cur))}
              onFocus={() => setActive(i)}
              onBlur={() => setActive((cur) => (cur === i ? -1 : cur))}
            >
              <span className="fmap__dot" aria-hidden="true" />
              <span className="fmap__label">
                <span className="fmap__title">{item.title}</span>
                {item.desc ? <span className="fmap__desc">{item.desc}</span> : null}
                <span className="fmap__url">{bare(item.url)}</span>
              </span>
            </a>
          )
        })}

        {active >= 0 && routes[active] ? (
          <i
            className="fmap__spark"
            key={`spark-${active}`}
            style={{ offsetPath: `path("${routes[active]}")` }}
            aria-hidden="true"
          />
        ) : null}
      </div>
    </div>
  )
}
