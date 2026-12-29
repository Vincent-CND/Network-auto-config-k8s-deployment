import { useEffect, useState } from 'react'
import {
  ArrowRight,
  ArrowUp,
  Check,
  CircleCheck,
  CircleChevronDown,
  Menu,
  Network,
  Router,
  Server,
  ShieldCheck,
  Waypoints,
  X,
} from 'lucide-react'
import { Brand } from './Brand'
import { NetworkIllustration } from './NetworkIllustration'
import './landing.css'

const sections = [
  { id: 'overview', name: 'Overview' },
  { id: 'features', name: 'Features' },
  { id: 'workflow', name: 'How it works' },
]

type Props = { signIn: () => void; register: () => void }

export function Landing({ signIn, register }: Props) {
  const [menu, setMenu] = useState(false)
  const [active, setActive] = useState('overview')
  useEffect(() => {
    function markSection() {
      const current = sections.filter(
        ({ id }) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < 160,
      )
      const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4
      setActive(bottom ? 'workflow' : (current.at(-1)?.id ?? 'overview'))
    }
    markSection()
    window.addEventListener('scroll', markSection, { passive: true })
    return () => window.removeEventListener('scroll', markSection)
  }, [])

  return (
    <div className="landing" id="overview">
      <header className="landing-header">
        <div className="wrap">
          <a href="#overview" aria-label="NetConfig home" onClick={() => setMenu(false)}>
            <Brand />
          </a>
          <nav className={menu ? 'menu-open' : ''} aria-label="Main" id="main-links">
            {sections.map((item) => (
              <a
                href={'#' + item.id}
                key={item.id}
                aria-current={active === item.id ? 'location' : undefined}
                onClick={() => setMenu(false)}
              >
                {item.name}
              </a>
            ))}
          </nav>
          <div className="row">
            <button
              className="sign-in"
              onClick={() => {
                setMenu(false)
                signIn()
              }}
            >
              Sign in
            </button>
            <button
              className="primary"
              onClick={() => {
                setMenu(false)
                register()
              }}
            >
              Get started <ArrowRight />
            </button>
            <button
              className="icon mobile-menu"
              aria-label="Toggle navigation"
              aria-expanded={menu}
              aria-controls="main-links"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main>
        <section className="hero">
          <div className="wrap">
            <div className="hero-copy">
              <div className="eyebrow">
                <Waypoints />
                Network automation
              </div>
              <h1>
                Your network,
                <br />
                <span>under control.</span>
              </h1>
              <p>
                Map your network, validate configurations, and deploy changes to Cisco devices from one
                workspace.
              </p>
              <div className="hero-actions">
                <button className="primary" onClick={register}>
                  Get started <ArrowRight />
                </button>
                <a className="secondary" href="#workflow">
                  <CircleChevronDown />
                  How it works
                </a>
              </div>
            </div>
            <NetworkIllustration />
          </div>
        </section>
        <section className="features" id="features" aria-label="Features">
          <div className="wrap">
            <div className="feature-row">
              <TopologyPreview />
              <div className="feature-copy">
                <div className="eyebrow">
                  <Network />
                  Network topology
                </div>
                <h2>See every connection.</h2>
                <p>
                  Build a map of your routers, switches, and interfaces. Select a device to inspect its
                  address and trace its connections.
                </p>
                <button className="text" onClick={signIn}>
                  Open your workspace <ArrowRight />
                </button>
              </div>
            </div>
            <div className="feature-row reverse">
              <div className="feature-copy">
                <div className="eyebrow">
                  <ShieldCheck />
                  Configuration checks
                </div>
                <h2>Catch conflicts early.</h2>
                <p>
                  Check VLAN names, port assignments, and device compatibility before you deploy. Review the
                  result for each device in your deployment history.
                </p>
                <button className="text" onClick={register}>
                  Create an account <ArrowRight />
                </button>
              </div>
              <section className="card preview">
                <div className="card-title">
                  <h3>Configuration validation</h3>
                  <small>Example</small>
                </div>
                {['Staff VLAN', 'Access ports', 'Switch trunk'].map((name, i) => (
                  <div className="sample-result" key={name}>
                    <span>
                      <strong>{name}</strong>
                      <small>{['VLAN 10', 'Gi0/2, Gi0/3', 'Gi0/1'][i]}</small>
                    </span>
                    <span className="badge good">
                      <CircleCheck />
                      Valid
                    </span>
                  </div>
                ))}
              </section>
            </div>
          </div>
        </section>
        <Workflow register={register} />
      </main>
      <footer className="wrap">
        <Brand />
        <a href="#overview">
          Back to top <ArrowUp />
        </a>
      </footer>
    </div>
  )
}

const switches = [
  { name: 'Core router', ip: '10.0.0.1', ports: 'Gi0/0 · Gi0/1' },
  { name: 'Switch 01', ip: '10.0.0.2', ports: 'Gi0/1' },
  { name: 'Switch 02', ip: '10.0.0.3', ports: 'Gi0/1' },
]

function TopologyPreview() {
  const [selected, setSelected] = useState(0)
  const device = switches[selected]
  return (
    <section className="card preview">
      <div className="card-title">
        <h3>Office network</h3>
        <small>Interactive example</small>
      </div>
      <div className="sample-map">
        <svg viewBox="0 0 400 180" preserveAspectRatio="none" aria-hidden="true">
          {['M200 37V84H92V132', 'M200 37V84H308V132'].map((d, i) => (
            <g key={d} opacity={selected === 0 || selected === i + 1 ? 1 : 0.25}>
              <path d={d} fill="none" stroke="#228ed2" strokeWidth="2" />
              <circle r="3" fill="#005691" className="packet">
                <animateMotion dur="3s" path={d} repeatCount="indefinite" />
              </circle>
            </g>
          ))}
        </svg>
        {switches.map(({ name }, i) => (
          <button key={name} onClick={() => setSelected(i)} aria-pressed={i === selected}>
            {i === 0 ? <Router /> : <Server />}
            {name}
          </button>
        ))}
      </div>
      <div className="preview-meta">
        <code>{device.ip}</code>
        <code>{device.ports}</code>
      </div>
    </section>
  )
}

const steps = [
  ['Map devices', 'Create a network, add your devices and connect their interfaces.'],
  ['Validate configurations', 'Select target devices and check the configurations together for conflicts.'],
  ['Deploy and review', 'Confirm the target list, run the deployment and check each result in History.'],
]
function Workflow({ register }: Pick<Props, 'register'>) {
  return (
    <section id="workflow" className="wrap workflow">
      <div>
        <h2>How it works</h2>
        <button className="primary" onClick={register}>
          Get started <ArrowRight />
        </button>
      </div>
      <ol>
        {steps.map(([name, detail], i) => (
          <li key={name}>
            <span>{i === 2 ? <Check /> : '0' + (i + 1)}</span>
            <div>
              <h3>{name}</h3>
              <p>{detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
