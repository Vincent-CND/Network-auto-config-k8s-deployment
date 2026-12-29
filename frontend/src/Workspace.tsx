import { useEffect, useState, type ReactNode } from 'react'
import {
  ArrowRight,
  ArrowRightLeft,
  Cable,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  CircleDashed,
  FileSliders,
  History,
  Info,
  Send,
  LayoutDashboard,
  LogOut,
  Network as NetworkIcon,
  Pencil,
  Plus,
  RefreshCw,
  Router,
  Search,
  Server,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { Brand } from './Brand'
import {
  api,
  errorText,
  getInventory,
  type Config,
  type Inventory,
  type Network,
  type Profile,
  type Validation,
} from './api'
import { Dialog, EditorDialog, configTypes, types, type Editor } from './Forms'
import { DeploymentHistory } from './DeploymentHistory'
import { DeploymentReview } from './DeploymentReview'
import { NetworkDetails } from './NetworkDetails'
import { Loading } from './Loading'
import { Topology } from './Topology'

const inventoryTabs = [
  { title: 'Overview', icon: LayoutDashboard },
  { title: 'Devices', icon: Server },
  { title: 'Connections', icon: Cable },
  { title: 'Configurations', icon: FileSliders },
]
const tabs = [...inventoryTabs, { title: 'History', icon: History }]
const historyTab = inventoryTabs.length
const empty: Inventory = { devices: [], links: [], configs: [] }
function Status({ config }: { config: Config }) {
  if (!config.targets.length)
    return (
      <span className="badge bad">
        <CircleAlert />
        No targets
      </span>
    )
  if (config.targets.some((t) => t.validationStatus === 'INVALID'))
    return (
      <span className="badge bad">
        <CircleAlert />
        Invalid
      </span>
    )
  if (config.targets.every((t) => t.validationStatus === 'VALID'))
    return (
      <span className="badge good">
        <CheckCircle2 />
        Valid
      </span>
    )
  return (
    <span className="badge">
      <CircleDashed />
      Not checked
    </span>
  )
}
function Empty({ title, hint, action }: { title: string; hint: string; action: ReactNode }) {
  return (
    <div className="empty">
      <NetworkIcon />
      <h2>{title}</h2>
      <p>{hint}</p>
      {action}
    </div>
  )
}

export function Workspace({ signOut }: { signOut: () => void }) {
  const [profile, setProfile] = useState<Profile>()
  const [networks, setNetworks] = useState<Network[]>([])
  const [requested, setRequested] = useState<number>()
  const [active, setActive] = useState<number>()
  const [data, setData] = useState<Inventory>(empty)
  const [version, setVersion] = useState(0)
  const [tab, setTab] = useState(0)
  const [showDetails, setShowDetails] = useState(false)
  const [review, setReview] = useState(false)
  const [account, setAccount] = useState(false)
  const [query, setQuery] = useState('')
  const [editor, setEditor] = useState<Editor>()
  const [selection, setSelection] = useState<number[]>([])
  const [validation, setValidation] = useState<Validation>()
  const [loading, setLoading] = useState(true)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const network = networks.find((n) => n.id === active)
  const { devices, links, configs } = data
  const path = '/networks/' + active
  const deviceName = (id: number) => devices.find((d) => d.id === id)?.hostname ?? 'Device #' + id
  const refresh = () => setVersion((v) => v + 1)

  useEffect(() => {
    let current = true
    async function load() {
      setLoading(true)
      setError('')
      const [info, list] = await Promise.all([
        api<{ message: Profile }>('/info'),
        api<Network[]>('/networks'),
      ])
      const saved = Number(sessionStorage.getItem('network.' + info.message.name))
      const id = list.find((n) => n.id === (requested ?? saved))?.id ?? list[0]?.id
      const inventory = id ? await getInventory(id) : empty
      if (!current) return
      setProfile(info.message)
      setNetworks(list)
      setData(inventory)
      setActive(id)
      if (id) sessionStorage.setItem('network.' + info.message.name, String(id))
      setLoading(false)
    }
    load().catch((err) => {
      if (current) {
        setError(errorText(err))
        setLoading(false)
      }
    })
    return () => {
      current = false
    }
  }, [requested, version])

  function navigate(i: number) {
    window.scrollTo(0, 0)
    setTab(i)
    setQuery('')
    setActionError('')
    setValidation(undefined)
    setSelection([])
  }
  function changeNetwork(id?: number) {
    setRequested(id)
    setData(empty)
    navigate(tab === historyTab ? historyTab : 0)
    refresh()
  }
  function finish(id?: number) {
    setEditor(undefined)
    if (id || (editor?.kind === 'delete' && editor.path === path)) changeNetwork(id)
    else {
      navigate(tab)
      refresh()
    }
  }

  async function validate() {
    setChecking(true)
    setActionError('')
    setValidation(undefined)
    try {
      const result = await api<Validation>(path + '/configurations/validate', 'POST', {
        configurationIds: selection,
      })
      const updates = new Map(result.results.map((t) => [t.id, t]))
      setData((prev) => ({
        ...prev,
        configs: prev.configs.map((c) => ({ ...c, targets: c.targets.map((t) => updates.get(t.id) ?? t) })),
      }))
      setValidation(result)
    } catch (err) {
      setActionError(errorText(err))
    } finally {
      setChecking(false)
    }
  }
  const addNetwork = (
    <button className="primary" onClick={() => setEditor({ kind: 'network' })}>
      <Plus />
      Create network
    </button>
  )
  const addDevice = (
    <button className="primary" onClick={() => setEditor({ kind: 'device' })}>
      <Plus />
      Add device
    </button>
  )
  const addLink = (
    <button className="primary" onClick={() => setEditor({ kind: 'connection' })}>
      <Plus />
      Add connection
    </button>
  )
  const addConfig = (
    <button className="primary" disabled={checking} onClick={() => setEditor({ kind: 'configuration' })}>
      <Plus />
      Create configuration
    </button>
  )
  const remove = (url: string, name: string) => (
    <button
      className="icon remove"
      disabled={checking}
      aria-label={'Delete ' + name}
      title={'Delete ' + name}
      onClick={() => setEditor({ kind: 'delete', path: url, name })}
    >
      <Trash2 />
    </button>
  )
  const matches = (...fields: string[]) =>
    fields.some((v) => v.toLowerCase().includes(query.trim().toLowerCase()))
  const visibleDevices = devices.filter((d) =>
    matches(d.hostname, d.ipAddress, types[d.deviceType] || d.deviceType),
  )
  const visibleLinks = links.filter((l) =>
    matches(
      deviceName(l.sourceDeviceId),
      deviceName(l.targetDeviceId),
      l.sourceInterface,
      l.targetInterface,
    ),
  )
  const visibleConfigs = configs.filter((c) =>
    matches(c.name, configTypes[c.configurationType] || c.configurationType),
  )
  const filtered = [0, visibleDevices.length, visibleLinks.length, visibleConfigs.length]
  const counts = [0, devices.length, links.length, configs.length]
  const all = visibleConfigs.length > 0 && visibleConfigs.every((c) => selection.includes(c.id))
  const select = (ids: number[]) => {
    setSelection(ids)
    setActionError('')
    setValidation(undefined)
  }
  const noDevices = (
    <Empty
      title="Add your first device"
      hint="Start with a router or switch to build your network."
      action={addDevice}
    />
  )
  const noLinks = (
    <Empty
      title="No connections yet"
      hint={
        devices.length < 2
          ? 'A connection needs at least two devices.'
          : 'Connect two devices by selecting their interfaces.'
      }
      action={devices.length < 2 ? addDevice : addLink}
    />
  )
  const noConfigs = (
    <Empty
      title="No configurations yet"
      hint="Choose a configuration type and the devices it applies to."
      action={addConfig}
    />
  )
  const busy = checking || loading
  return (
    <div className="workspace">
      <header className="bar">
        <Brand />
        <div className="network-picker">
          <NetworkIcon />
          <select
            aria-label="Current network"
            value={active ?? ''}
            disabled={busy || !networks.length}
            onChange={(e) => changeNetwork(+e.target.value)}
          >
            {!networks.length && <option value="">No networks</option>}
            {networks.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name}
              </option>
            ))}
          </select>
          <ChevronDown />
        </div>
        <button
          className="icon"
          title="Create network"
          aria-label="Create network"
          disabled={busy}
          onClick={() => setEditor({ kind: 'network' })}
        >
          <Plus />
        </button>
        <div className="spacer" />
        <button className="profile" aria-label="Account" onClick={() => setAccount(true)}>
          {profile?.name[0]?.toUpperCase() || '?'}
        </button>
      </header>
      <nav aria-label="Workspace">
        {tabs.map(({ title, icon: Icon }, i) => (
          <button
            key={title}
            aria-current={tab === i ? 'page' : undefined}
            disabled={busy || !network}
            onClick={() => navigate(i)}
          >
            <Icon />
            {title}
          </button>
        ))}
      </nav>
      <main className="content">
        {error ? (
          <Empty
            title="Could not load workspace"
            hint={error}
            action={
              <div className="row">
                <button className="secondary" onClick={refresh}>
                  Try again
                </button>
                <button className="text" onClick={signOut}>
                  Sign out
                </button>
              </div>
            }
          />
        ) : loading ? (
          <Loading label="Loading workspace" />
        ) : !network ? (
          <section className="card first">
            <Empty
              title="Create your first network"
              hint="A network keeps your devices, connections and configurations together."
              action={addNetwork}
            />
          </section>
        ) : tab === historyTab ? (
          <DeploymentHistory key={network.id} network={network} configs={configs} />
        ) : (
          <>
            <div className="page-title">
              <div>
                <h1>{tab === 0 ? network.name : tabs[tab].title}</h1>
                {tab === 0 ? (
                  <p>{network.description}</p>
                ) : (
                  <p>
                    {network.name} / {counts[tab]}{' '}
                    {counts[tab] === 1
                      ? tabs[tab].title.toLowerCase().slice(0, -1)
                      : tabs[tab].title.toLowerCase()}
                  </p>
                )}
              </div>
              <div className="row">
                <button
                  className="icon"
                  aria-label="Refresh workspace"
                  title="Refresh workspace"
                  disabled={busy}
                  onClick={() => {
                    navigate(tab)
                    refresh()
                  }}
                >
                  <RefreshCw />
                </button>
                {tab === 0 && (
                  <>
                    <button
                      className="icon"
                      title="Network details"
                      aria-label="Network details"
                      onClick={() => setShowDetails(true)}
                    >
                      <Info />
                    </button>
                    <button
                      className="icon"
                      title="Edit network"
                      aria-label="Edit network"
                      onClick={() => setEditor({ kind: 'network', data: network })}
                    >
                      <Pencil />
                    </button>
                    {remove(path, network.name)}
                  </>
                )}
                {devices.length > 0 &&
                  (tab === 0 || tab === 1
                    ? addDevice
                    : tab === 2 && links.length
                      ? addLink
                      : tab === 3 && configs.length
                        ? addConfig
                        : null)}
              </div>
            </div>
            {tab === 0 ? (
              <div className="overview">
                <div className="stats">
                  {inventoryTabs.slice(1).map(({ title, icon: Icon }, i) => (
                    <button className="card stat" key={title} onClick={() => navigate(i + 1)}>
                      <Icon />
                      <span>{title}</span>
                      <b>{counts[i + 1]}</b>
                      <ArrowRight />
                    </button>
                  ))}
                </div>
                {devices.length ? (
                  <Topology
                    devices={devices}
                    links={links}
                    edit={(d) => setEditor({ kind: 'device', data: d })}
                  />
                ) : (
                  <section className="card first">{noDevices}</section>
                )}
                {!!devices.length && (
                  <section className="card">
                    <div className="card-title">
                      <h2>
                        <FileSliders />
                        Configurations
                      </h2>
                      <button className="text" onClick={() => navigate(3)}>
                        View all <ArrowRight />
                      </button>
                    </div>
                    {configs.length
                      ? [...configs]
                          .sort((a, b) => b.id - a.id)
                          .slice(0, 4)
                          .map((c) => (
                            <button
                              key={c.id}
                              className="summary"
                              onClick={() => setEditor({ kind: 'details', data: c })}
                            >
                              <span>{c.name}</span>
                              <Status config={c} />
                            </button>
                          ))
                      : noConfigs}
                  </section>
                )}
              </div>
            ) : (
              <section className="card inventory">
                {!devices.length ? (
                  noDevices
                ) : tab === 2 && !links.length ? (
                  noLinks
                ) : tab === 3 && !configs.length ? (
                  noConfigs
                ) : (
                  <>
                    <div className="toolbar">
                      <span className="input-icon">
                        <Search />
                        <input
                          aria-label={'Search ' + tabs[tab].title.toLowerCase()}
                          placeholder={'Search ' + tabs[tab].title.toLowerCase()}
                          type="search"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                        />
                      </span>
                      {tab === 3 && (
                        <div className="row">
                          <button
                            className="secondary"
                            onClick={validate}
                            disabled={!selection.length || checking}
                          >
                            <ShieldCheck />
                            {checking ? 'Validating…' : 'Validate selected (' + selection.length + ')'}
                          </button>
                          <button
                            className="primary"
                            disabled={!validation?.valid || checking}
                            onClick={() => setReview(true)}
                          >
                            <Send /> Review deployment
                          </button>
                        </div>
                      )}
                    </div>
                    {tab === 3 && !validation && !checking && (
                      <p className="report">
                        Select configurations and validate them together to enable deployment.
                      </p>
                    )}
                    {actionError && <div role="alert">{actionError}</div>}
                    {validation && (
                      <div role="status" className={'report ' + (validation.valid ? 'success' : 'danger')}>
                        <button
                          className="icon"
                          aria-label="Close results"
                          onClick={() => setValidation(undefined)}
                        >
                          <X />
                        </button>
                        <strong>
                          {validation.valid
                            ? 'All selected configurations passed validation.'
                            : 'Validation found issues.'}
                        </strong>
                        {validation.missingTargets.map((id) => (
                          <p key={id}>{configs.find((c) => c.id === id)?.name} — No target devices</p>
                        ))}
                        {validation.results
                          .filter((t) => t.validationErrors?.length)
                          .map((t) => (
                            <p key={t.id}>
                              {configs.find((c) => c.id === t.configurationId)?.name} ·{' '}
                              {deviceName(t.deviceId)} — {t.validationErrors?.join(', ')}
                            </p>
                          ))}
                      </div>
                    )}
                    {!filtered[tab] ? (
                      <p className="loading">No matching {tabs[tab].title.toLowerCase()}.</p>
                    ) : (
                      <div className="table-scroll">
                        {tab === 1 && (
                          <table className="devices">
                            <thead>
                              <tr>
                                <th>Hostname</th>
                                <th>Device type</th>
                                <th>IPv4 address</th>
                                <th>SSH user</th>
                                <th>Port</th>
                                <th />
                              </tr>
                            </thead>
                            <tbody>
                              {visibleDevices.map((d) => (
                                <tr key={d.id}>
                                  <td>
                                    <button
                                      className="inline"
                                      onClick={() => setEditor({ kind: 'device', data: d })}
                                    >
                                      {d.deviceType === 'ROUTER' ? <Router /> : <Server />}
                                      {d.hostname}
                                    </button>
                                  </td>
                                  <td>{types[d.deviceType] ?? d.deviceType}</td>
                                  <td>
                                    <code>{d.ipAddress}</code>
                                  </td>
                                  <td data-label="SSH user">{d.sshUsername}</td>
                                  <td data-label="SSH port">{d.sshPort}</td>
                                  <td>
                                    <div className="row">
                                      <button
                                        className="icon"
                                        aria-label={'Edit ' + d.hostname}
                                        onClick={() => setEditor({ kind: 'device', data: d })}
                                      >
                                        <Pencil />
                                      </button>
                                      {remove('/devices/' + d.id, d.hostname)}
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                        {tab === 2 && (
                          <table className="links">
                            <thead>
                              <tr>
                                <th>Source device</th>
                                <th>Interface</th>
                                <th />
                                <th>Target device</th>
                                <th>Interface</th>
                                <th />
                              </tr>
                            </thead>
                            <tbody>
                              {visibleLinks.map((l) => (
                                <tr key={l.id}>
                                  <td>{deviceName(l.sourceDeviceId)}</td>
                                  <td>
                                    <code>{l.sourceInterface}</code>
                                  </td>
                                  <td>
                                    <ArrowRightLeft />
                                  </td>
                                  <td>{deviceName(l.targetDeviceId)}</td>
                                  <td>
                                    <code>{l.targetInterface}</code>
                                  </td>
                                  <td>{remove('/connections/' + l.id, 'connection ' + l.id)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                        {tab === 3 && (
                          <table className="configs">
                            <thead>
                              <tr>
                                <th>
                                  <input
                                    type="checkbox"
                                    aria-label="Select all visible configurations"
                                    disabled={checking}
                                    checked={all}
                                    onChange={() =>
                                      select(
                                        all
                                          ? selection.filter(
                                              (id) => !visibleConfigs.some((c) => c.id === id),
                                            )
                                          : [
                                              ...new Set([
                                                ...selection,
                                                ...visibleConfigs.map((c) => c.id),
                                              ]),
                                            ],
                                      )
                                    }
                                  />
                                </th>
                                <th>
                                  <span className="desktop">Name</span>
                                  <span className="mobile">Select all</span>
                                </th>
                                <th>Type</th>
                                <th>Targets</th>
                                <th>Validation</th>
                                <th />
                              </tr>
                            </thead>
                            <tbody>
                              {visibleConfigs.map((c) => (
                                <tr key={c.id}>
                                  <td>
                                    <input
                                      type="checkbox"
                                      aria-label={'Select ' + c.name}
                                      disabled={checking}
                                      checked={selection.includes(c.id)}
                                      onChange={(e) =>
                                        select(
                                          e.target.checked
                                            ? [...selection, c.id]
                                            : selection.filter((id) => id !== c.id),
                                        )
                                      }
                                    />
                                  </td>
                                  <td>
                                    <button
                                      className="inline"
                                      onClick={() => setEditor({ kind: 'details', data: c })}
                                    >
                                      {c.name}
                                    </button>
                                  </td>
                                  <td>{configTypes[c.configurationType] ?? c.configurationType}</td>
                                  <td data-label="Targets">
                                    {c.targets.map((t) => deviceName(t.deviceId)).join(', ') || '—'}
                                  </td>
                                  <td>
                                    <Status config={c} />
                                  </td>
                                  <td>{remove('/configurations/' + c.id, c.name)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    )}
                  </>
                )}
              </section>
            )}
          </>
        )}
      </main>
      {showDetails && network && <NetworkDetails network={network} close={() => setShowDetails(false)} />}
      {review && network && (
        <DeploymentReview
          network={network}
          configs={configs.filter((config) => selection.includes(config.id))}
          deviceName={deviceName}
          close={() => {
            setReview(false)
            setValidation(undefined)
            refresh()
          }}
          showHistory={() => {
            setReview(false)
            navigate(historyTab)
            refresh()
          }}
        />
      )}
      {editor && (
        <EditorDialog
          editor={editor}
          network={network}
          devices={devices}
          links={links}
          close={() => setEditor(undefined)}
          done={finish}
        />
      )}
      {account && (
        <Dialog title="Account" close={() => setAccount(false)}>
          <div className="dialog-content">
            {profile && (
              <>
                <h3>{profile.name}</h3>
                <p>
                  {profile.email} · {profile.role}
                </p>
              </>
            )}
            <button className="secondary" onClick={signOut}>
              <LogOut />
              Sign out
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
