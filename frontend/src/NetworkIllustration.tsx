import { useState } from 'react'

const diamond = 'M-98 -5 -10 -51Q0 -56 10 -51L98 -5Q108 0 98 5L10 51Q0 56 -10 51L-98 5Q-108 0 -98 -5'
const nodes = [
  { id: 'SRV-01', name: 'Server', x: 128, y: 205, label: -152, address: '10.0.0.10' },
  { id: 'WAN', name: 'Cloud', x: 614, y: 198, label: -145, address: 'WAN uplink' },
  { id: 'SW-01', name: 'Switch', x: 128, y: 425, label: 100, address: '10.0.0.2' },
  { id: 'PC-01', name: 'Workstation', x: 614, y: 430, label: 95, address: '10.0.0.25' },
  { id: 'RTR-01', name: 'Core router', x: 370, y: 312, label: 123, address: '10.0.0.1' },
]
const paths = [
  'M370 312 226 240 214 246 144 211',
  'M370 312 490 252 484 249 598 192',
  'M370 312 262 366 271 371 144 435',
  'M370 312 522 388 530 384 598 418',
]

function Tile({ blue = false }: { blue?: boolean }) {
  return (
    <g>
      <path
        d="M-103 0v15q0 3 6 6l87 46q10 5 20 0l87-46q6-3 6-6V0Z"
        fill={blue ? 'url(#blue-side)' : 'url(#tile-side)'}
        stroke={blue ? '#0064b1' : '#a9cbea'}
      />
      <path
        d={diamond}
        fill={blue ? 'url(#blue-top)' : 'url(#tile-top)'}
        stroke={blue ? '#50c7ff' : '#a9cbea'}
        strokeWidth="1.5"
      />
      <path d="M-101 3 -9 51 Q0 55 9 51 L101 3" fill="none" stroke="#fff" opacity=".8" />
    </g>
  )
}

function Ports() {
  return (
    <g transform="translate(-94 6) skewY(27.5)">
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} transform={`translate(${i * 9} 0)`}>
          <rect y="1" width="7" height="7" rx="1" fill="#143f62" />
          <path d="M1 2h5" stroke={i % 3 ? '#65bcec' : '#00ff00'} strokeWidth="1.4" />
        </g>
      ))}
      <circle cx="78" cy="5" r="2" fill="#00ff00" />
      <circle cx="85" cy="5" r="2" fill="#ffa500" />
    </g>
  )
}

function Server() {
  return (
    <g transform="translate(0 -20) scale(.79)">
      {[0, -35, -70].map((y) => (
        <g key={y} transform={`translate(0 ${y})`}>
          <path d="M-103 0v25l98 51h10l98-51V0Z" fill="#104778" />
          <Tile />
          <g transform="translate(-99 5) skewY(27.5)">
            <rect width="94" height="22" rx="3" fill="#113454" stroke="#5b96c2" />
            <rect x="7" y="6" width="54" height="10" rx="1" fill="url(#slits)" />
            <circle cx="72" cy="11" r="2.6" fill="#00ff00" />
            <circle cx="83" cy="11" r="2.6" fill="#00ffff" />
          </g>
        </g>
      ))}
    </g>
  )
}

function Cloud() {
  const shape = 'M-58 0a25 25 0 0 1-3-50A40 40 0 0 1 17-64a28 28 0 0 1 43 23A21 21 0 0 1 58 0Z'
  return (
    <g transform="translate(2 -12) skewY(-18)">
      <path d={shape} transform="translate(-14 -11)" fill="#7abffa" stroke="#489fe9" strokeWidth="2" />
      <path d={shape} fill="url(#cloud)" stroke="#6cb5ed" strokeWidth="2.3" />
      <path
        d="M-14 -39 0 -53 14 -39M0 -51V-19"
        fill="none"
        stroke="#005691"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  )
}

function Laptop() {
  return (
    <g transform="translate(-6 -12) scale(.93)">
      <path d="M-83 -23 1 -66 91 -20v6L9 29l-92-46Z" fill="#447dac" stroke="#3b7eba" />
      <path d="M-83 -23 1 -66 91 -20 9 23Z" fill="#cee7fc" stroke="#a3ceed" />
      <g transform="matrix(.96 .49 -.96 .49 -53 -26)">
        <rect width="82" height="38" rx="2" fill="#548bb8" />
        {[6, 14, 22, 30].map((y) => (
          <path key={y} d={`M3 ${y}h76`} stroke="#cff2ff" strokeDasharray="6 2" strokeWidth="4" />
        ))}
        <rect x="25" y="42" width="32" height="14" rx="2" fill="#9abfe0" />
      </g>
      <g transform="matrix(1 -.51 .11 1 -84 -104)">
        <rect width="92" height="83" rx="5" fill="#10365b" stroke="#467aa7" strokeWidth="2" />
        <rect x="5" y="6" width="82" height="70" rx="2" fill="url(#blue-top)" />
        <g fill="none" stroke="#dbfaff" strokeWidth="3" strokeLinecap="round">
          <path d="M17 25 25 32 17 39M31 39h14" />
          <path d="M17 53h34m6 0h14M17 61h14m6 0h23" opacity=".65" />
        </g>
      </g>
    </g>
  )
}

function Router() {
  return (
    <g transform="translate(0 -34) scale(1.14)">
      <g transform="translate(0 26)">
        <Tile blue />
        <Ports />
      </g>
      <path d="M-94 15v11L0 75 94 26V15Z" fill="#003765" />
      <path d="M-94 21 0 70 94 21" stroke="#00ffff" strokeWidth="2.3" fill="none" />
      <Tile blue />
      <Ports />
      <g
        transform="scale(1 .52) rotate(45)"
        fill="none"
        stroke="#fff"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {[0, 90, 180, 270].map((angle) => (
          <path key={angle} d="M14 0H44M31 -12 44 0 31 12" transform={`rotate(${angle})`} />
        ))}
      </g>
    </g>
  )
}

function Switch() {
  return (
    <g transform="translate(0 -21) scale(.86)">
      <Tile />
      <Ports />
      <g
        transform="scale(1 .52) rotate(45)"
        fill="none"
        stroke="#0072bd"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M-35 -13H35l-12-12M35 13H-35l12 12" />
      </g>
    </g>
  )
}

const hardware = [Server, Cloud, Switch, Laptop, Router]

// Sơ đồ minh họa không đọc dữ liệu của tài khoản. Chọn một nút để xem địa chỉ mẫu.
export function NetworkIllustration() {
  const [selected, setSelected] = useState<number>()
  return (
    <svg
      className="network-art"
      viewBox="0 0 740 575"
      role="group"
      aria-label="Interactive example topology"
    >
      <defs>
        <linearGradient id="tile-top" x2=".35" y2="1">
          <stop stopColor="white" />
          <stop offset="1" stopColor="#e9f5ff" />
        </linearGradient>
        <linearGradient id="tile-side">
          <stop stopColor="#c9e6ff" />
          <stop offset=".48" stopColor="#90b9df" />
          <stop offset=".52" stopColor="#cde9ff" />
          <stop offset="1" stopColor="#78afe1" />
        </linearGradient>
        <linearGradient id="blue-top" x2=".85" y2="1">
          <stop stopColor="#35b6ff" />
          <stop offset=".6" stopColor="#0076ce" />
          <stop offset="1" stopColor="#005691" />
        </linearGradient>
        <linearGradient id="blue-side">
          <stop stopColor="#005ca3" />
          <stop offset=".49" stopColor="#003976" />
          <stop offset=".54" stopColor="#007adb" />
          <stop offset="1" stopColor="#005291" />
        </linearGradient>
        <linearGradient id="cloud" x2=".2" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#bfdefb" />
        </linearGradient>
        <pattern id="slits" width="4" height="10" patternUnits="userSpaceOnUse">
          <rect width="2" height="10" fill="#5593bd" />
        </pattern>
        <pattern id="mesh" patternUnits="userSpaceOnUse" width="84" height="42">
          <path d="M0 0 84 42M0 42 84 0" fill="none" stroke="#b8d7f0" strokeWidth=".85" />
          <circle cx="42" cy="21" r="1.6" fill="#7dbdeb" />
        </pattern>
        <radialGradient id="fog">
          <stop offset=".52" stopColor="white" />
          <stop offset="1" />
        </radialGradient>
        <mask id="fade-grid">
          <ellipse cx="370" cy="302" rx="416" ry="310" fill="url(#fog)" />
        </mask>
        <filter id="shadow" x="-60%" width="220%" y="-50%" height="220%">
          <feDropShadow dx="0" dy="13" stdDeviation="10" floodColor="#005691" floodOpacity=".21" />
        </filter>
        <filter id="glow" x="-60%" width="220%" y="-60%" height="220%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <rect width="740" height="575" fill="url(#mesh)" mask="url(#fade-grid)" opacity=".8" />
      <g fill="none" stroke="#87c2ef" strokeWidth="1.4" strokeDasharray="5 6">
        <path d="M144 211 354 106 427 142 449 131 598 206 699 257 573 320 654 361 598 389" />
        <path d="M144 211 39 264 115 302 74 323 170 371M145 435 353 539 447 492 488 512 621 445" />
        <path d="M369 230 281 186 219 217M369 389 452 431 511 401" />
      </g>
      {[
        [354, 106],
        [40, 264],
        [281, 186],
        [699, 257],
        [353, 539],
        [452, 431],
        [115, 302],
        [573, 320],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="4" stroke="#75b9ef" fill="white" strokeWidth="2" />
      ))}
      {paths.map((d, i) => (
        <g
          key={d}
          fill="none"
          opacity={selected === undefined || selected === i || selected === 4 ? 1 : 0.22}
        >
          <path d={d} stroke="#00c9ff" strokeWidth="10" opacity=".35" filter="url(#glow)" />
          <path d={d} stroke="#0087eb" strokeWidth="3" strokeLinejoin="round" />
          <path d={d} transform="translate(0 8)" stroke="#71c9fc" strokeWidth="1.4" />
          <circle className="packet" r="5" fill="#00ffff" stroke="#0075c9" strokeWidth="2">
            <animateMotion
              begin={`-${i * 0.6 + 0.7}s`}
              dur={`${2.5 + i * 0.35}s`}
              repeatCount="indefinite"
              path={d}
            />
          </circle>
        </g>
      ))}
      {nodes.map(({ id, name, x, y, label, address }, i) => {
        const Device = hardware[i]
        const active = selected === i
        const toggle = () => setSelected(active ? undefined : i)
        return (
          <g
            key={id}
            transform={`translate(${x} ${y})`}
            role="button"
            className="diagram-node"
            tabIndex={0}
            aria-label={name}
            aria-pressed={active}
            onClick={toggle}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                toggle()
              }
            }}
          >
            <g filter="url(#shadow)" transform={i === 4 ? 'scale(1.38)' : undefined}>
              <Tile />
            </g>
            <g className="hardware">
              <Device />
            </g>
            <g transform={`translate(0 ${label})`} className="node-label">
              <rect x={active ? -79 : -54} y="-18" width={active ? 158 : 108} height="36" rx="8" />
              {!active && <circle cx="-35" r="4.5" fill="#00ff00" stroke="#119453" />}
              <text x={active ? 0 : 9} y="5.6" textAnchor="middle">
                {active ? address : id}
              </text>
            </g>
          </g>
        )
      })}
    </svg>
  )
}
