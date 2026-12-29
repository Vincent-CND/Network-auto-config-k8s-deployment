import { useEffect, useRef, useState } from 'react'
import { Minus, Plus, Scan, Waypoints } from 'lucide-react'
import { Hardware, HardwareDefs } from './NetworkPanel'
import type { Device, Inventory } from './api'

export function Topology({
  devices,
  links,
  edit,
}: Pick<Inventory, 'devices' | 'links'> & { edit: (d: Device) => void }) {
  const map = useRef<HTMLDivElement>(null)
  const [compact, setCompact] = useState(false)
  const [scale, setScale] = useState(1)
  const [focus, setFocus] = useState<number>()
  const degree = new Map<number, number>()
  for (const link of links) {
    for (const id of [link.sourceDeviceId, link.targetDeviceId]) degree.set(id, (degree.get(id) ?? 0) + 1)
  }
  const ordered = [...devices].sort((a, b) => (degree.get(b.id) ?? 0) - (degree.get(a.id) ?? 0))
  const count = ordered.length
  // Dựa vào chiều rộng của khung sơ đồ để các thiết bị vẫn nằm trong màn hình nhỏ.
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setCompact(entry.contentRect.width < 560))
    observer.observe(map.current!)
    return () => observer.disconnect()
  }, [])

  const cols = compact ? 2 : Math.max(3, Math.ceil(Math.sqrt(count * 1.65)))
  const width = compact || count <= 2 ? 368 : cols * 195
  const height = compact
    ? Math.ceil(count / 2) * 157
    : count <= 3
      ? 250
      : count <= 7
        ? 400
        : Math.ceil(count / cols) * 157
  function position(i: number) {
    if (compact) {
      const center = count % 2 === 1 && i === 0
      const slot = i + (count % 2)
      return {
        x: center ? width / 2 : (((slot % 2) + 0.5) * width) / 2,
        y: Math.floor(slot / 2) * 157 + 74,
      }
    }
    if (count < 4) return { x: width / 2 + (i - (count - 1) / 2) * 190, y: height / 2 - 10 }
    if (count <= 7) {
      if (!i) return { x: width / 2, y: height / 2 - 10 }
      const a = (2 * Math.PI * (i - 1)) / (count - 1)
      return { x: width / 2 + Math.cos(a) * (width / 2 - 90), y: 190 + Math.sin(a) * 130 }
    }
    return { x: ((i % cols) + 0.5) * 195, y: Math.floor(i / cols) * 157 + 70 }
  }
  const points = new Map(ordered.map((d, i) => [d.id, position(i)]))
  return (
    <section className="card topology">
      <div className="card-title">
        <h2>
          <Waypoints />
          Network topology
        </h2>
        <div className="row">
          <button
            className="icon"
            aria-label="Zoom out"
            disabled={scale <= 0.75}
            onClick={() => setScale(scale - 0.25)}
          >
            <Minus />
          </button>
          <button className="icon" aria-label="Reset zoom" onClick={() => setScale(1)}>
            <Scan />
          </button>
          <button
            className="icon"
            aria-label="Zoom in"
            disabled={scale >= 2}
            onClick={() => setScale(scale + 0.25)}
          >
            <Plus />
          </button>
        </div>
      </div>
      <div className="map" ref={map}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{
            width: scale * 100 + '%',
            flexShrink: 0,
            height: Math.max(height, 310) * scale,
          }}
        >
          <HardwareDefs />
          {links.map((l) => {
            const a = points.get(l.sourceDeviceId),
              b = points.get(l.targetDeviceId)
            if (!a || !b) return null
            const dim = focus && focus !== l.sourceDeviceId && focus !== l.targetDeviceId
            return (
              <g key={l.id} opacity={dim ? 0.18 : 1}>
                <title>
                  {l.sourceInterface} ↔ {l.targetInterface}
                </title>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#7ed6ff" strokeWidth="7" opacity=".23" />
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--accent)" strokeWidth="2" />
                <circle className="packet" r="3" stroke="#005691" fill="#00ffff">
                  <animateMotion
                    dur="3.5s"
                    repeatCount="indefinite"
                    path={`M${a.x} ${a.y} L${b.x} ${b.y}`}
                  />
                </circle>
              </g>
            )
          })}
          {ordered.map((d) => {
            const { x, y } = points.get(d.id)!
            return (
              <g
                key={d.id}
                role="button"
                aria-label={'Edit ' + d.hostname}
                tabIndex={0}
                className="node"
                transform={`translate(${x} ${y})`}
                onClick={() => edit(d)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    edit(d)
                  }
                }}
                onFocus={() => setFocus(d.id)}
                onBlur={() => setFocus(undefined)}
                onMouseEnter={() => setFocus(d.id)}
                onMouseLeave={() => setFocus(undefined)}
              >
                <g transform="scale(.38)">
                  <Hardware
                    layers={d.deviceType === 'L3_SWITCH' ? 2 : 1}
                    router={d.deviceType === 'ROUTER'}
                  />
                </g>
                <rect x="-76" y="28" width="152" height="41" rx="6" fill="var(--panel)" />
                <text y="43">{d.hostname.length > 18 ? d.hostname.slice(0, 16) + '…' : d.hostname}</text>
                <text y="60" className="ip">
                  {d.ipAddress}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </section>
  )
}
