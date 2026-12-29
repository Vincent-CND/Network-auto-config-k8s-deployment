import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Plus, X } from 'lucide-react'
import { api, errorText, type Device, type Network, type Config, type Link } from './api'

export type Editor =
  | { kind: 'network'; data?: Network }
  | { kind: 'device'; data?: Device }
  | { kind: 'connection' }
  | { kind: 'configuration' }
  | { kind: 'delete'; path: string; name: string }
  | { kind: 'details'; data: Config }

export const types: Record<string, string> = {
  ROUTER: 'Router',
  L2_SWITCH: 'Layer 2 switch',
  L3_SWITCH: 'Layer 3 switch',
}
const capabilities: Record<string, string[]> = {
  VLAN: ['L2_SWITCH', 'L3_SWITCH'],
  ACCESS_PORT: ['L2_SWITCH', 'L3_SWITCH'],
  TRUNK_PORT: ['L2_SWITCH', 'L3_SWITCH'],
  DHCP: ['ROUTER', 'L3_SWITCH'],
  OSPF: ['ROUTER', 'L3_SWITCH'],
  NTP: Object.keys(types),
}
export const configTypes: Record<string, string> = {
  VLAN: 'VLAN',
  ACCESS_PORT: 'Access port',
  TRUNK_PORT: 'Trunk port',
  DHCP: 'DHCP',
  OSPF: 'OSPF',
  NTP: 'NTP',
}
const ip =
  '(?:(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])[.]){3}(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])'
const number = (max = 65535) => ({ type: 'number', min: 1, max })
const split = (value: string) =>
  value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
export function Dialog({
  title,
  close,
  children,
  busy = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  busy?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector<HTMLInputElement>('input:not([type=checkbox])')?.focus()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
    >
      <div className="card-title">
        <h2>{title}</h2>
        <button className="icon" aria-label="Close" disabled={busy} onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  )
}

function Parameters({ type }: { type: string }) {
  const [networks, setNetworks] = useState(1)
  return (
    <>
      {(type === 'VLAN' || type === 'ACCESS_PORT') && (
        <label>
          VLAN ID
          <input required name="vlanId" {...number(4094)} placeholder="10" />
        </label>
      )}
      {type === 'VLAN' && (
        <label>
          VLAN name
          <input required name="vlanName" placeholder="STAFF" maxLength={32} pattern="[a-zA-Z0-9_\-]+" />
        </label>
      )}
      {type.endsWith('_PORT') && (
        <label className="wide">
          Interfaces, comma-separated
          <input required name="interfaces" placeholder="Gi0/1, Gi0/2" />
        </label>
      )}
      {type === 'TRUNK_PORT' && (
        <>
          <label>
            Allowed VLANs
            <input required name="allowedVlans" placeholder="10, 20, 30" />
          </label>
          <label>
            Native VLAN (optional)
            <input name="nativeVlan" {...number(4094)} placeholder="1" />
          </label>
        </>
      )}
      {type === 'NTP' && (
        <label className="wide">
          NTP server
          <input required name="server" pattern={ip} placeholder="192.168.1.10" />
        </label>
      )}
      {type === 'DHCP' && (
        <>
          <label>
            Pool name
            <input required name="poolName" placeholder="STAFF" pattern="[a-zA-Z0-9_\-]+" />
          </label>
          <label>
            Network
            <input required name="network" pattern={ip} placeholder="192.168.1.0" />
          </label>
          <label>
            Subnet mask
            <input required name="subnetMask" pattern={ip} placeholder="255.255.255.0" />
          </label>
          <label>
            Gateway
            <input required name="gateway" pattern={ip} placeholder="192.168.1.1" />
          </label>
          <label>
            DNS server
            <input required name="dnsServer" pattern={ip} placeholder="1.1.1.1" />
          </label>
          <label>
            Excluded IPs (optional)
            <input name="excludedAddresses" placeholder="192.168.1.1, 192.168.1.2" />
          </label>
        </>
      )}
      {type === 'OSPF' && (
        <>
          <label className="wide">
            Process ID
            <input required name="processId" {...number()} placeholder="1" />
          </label>
          {Array.from({ length: networks }, (_, i) => (
            <div className="wide ospf" key={i}>
              <label>
                Network
                <input name="network" required pattern={ip} placeholder="10.0.0.0" />
              </label>
              <label>
                Wildcard
                <input name="wildcard" required pattern={ip} placeholder="0.0.0.255" />
              </label>
              <label>
                Area
                <input name="area" required type="number" min="0" max="4294967295" placeholder="0" />
              </label>
            </div>
          ))}
          <button type="button" className="text" onClick={() => setNetworks(networks + 1)}>
            <Plus />
            Add network
          </button>
          {networks > 1 && (
            <button type="button" className="text" onClick={() => setNetworks(networks - 1)}>
              Remove last
            </button>
          )}
        </>
      )}
    </>
  )
}

function parameters(type: string, form: FormData) {
  const value = (key: string) => String(form.get(key) ?? '').trim()
  const interfaces = split(value('interfaces'))
  const vlanId = Number(value('vlanId'))
  switch (type) {
    case 'VLAN':
      return { vlanId, vlanName: value('vlanName') }
    case 'ACCESS_PORT':
      return { interfaces, vlanId }
    case 'TRUNK_PORT':
      return {
        interfaces,
        allowedVlans: split(value('allowedVlans')).map(Number),
        nativeVlan: Number(value('nativeVlan')) || undefined,
      }
    case 'DHCP':
      return {
        poolName: value('poolName'),
        network: value('network'),
        subnetMask: value('subnetMask'),
        gateway: value('gateway'),
        dnsServer: value('dnsServer'),
        excludedAddresses: split(value('excludedAddresses')),
      }
    case 'OSPF':
      return {
        processId: Number(value('processId')),
        networks: form.getAll('network').map((network, i) => ({
          network,
          wildcard: form.getAll('wildcard')[i],
          area: Number(form.getAll('area')[i]),
        })),
      }
    case 'NTP':
      return { server: value('server') }
  }
}

export function EditorDialog({
  editor,
  network,
  devices,
  links,
  close,
  done,
}: {
  editor: Editor
  network?: Network
  devices: Device[]
  links: Link[]
  close: () => void
  done: (id?: number) => void
}) {
  const [type, setType] = useState('VLAN')
  const [source, setSource] = useState(devices[0]?.id)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const device = editor.kind === 'device' ? editor.data : undefined
  const net = editor.kind === 'network' ? editor.data : undefined
  const title = {
    network: net ? 'Edit network' : 'Create network',
    device: device ? 'Edit device' : 'Add device',
    connection: 'Add connection',
    configuration: 'Create configuration',
    delete: 'Confirm deletion',
    details: 'Configuration details',
  }[editor.kind]
  const targets = devices.filter((d) => capabilities[type].includes(d.deviceType))
  const path = '/networks/' + network?.id

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const value = (key: string) => String(form.get(key) ?? '').trim()
    setBusy(true)
    setError('')
    try {
      let id: number | undefined
      if (editor.kind === 'network') {
        if (!value('name') || !value('description'))
          throw new Error('Enter a network name and description.')
        const result = await api<{ network?: Network }>(net ? path : '/networks', net ? 'PATCH' : 'POST', {
          name: value('name'),
          description: value('description'),
        })
        id = result.network?.id
        // POST /networks có thể chỉ trả message. Lấy ID mới nhất trùng tên và mô tả.
        if (!net && !id) {
          const networks = await api<Network[]>('/networks')
          id = networks
            .filter((n) => n.name === value('name') && n.description === value('description'))
            .sort((a, b) => b.id - a.id)[0]?.id
        }
      } else if (editor.kind === 'device') {
        await api(device ? '/devices/' + device.id : path + '/devices', device ? 'PATCH' : 'POST', {
          hostname: value('hostname'),
          ipAddress: value('ipAddress'),
          deviceType: value('deviceType'),
          sshUserName: value('sshUserName'),
          sshPort: Number(value('sshPort')),
          sshPassword: form.get('sshPassword') || undefined,
        })
      } else if (editor.kind === 'connection') {
        const result = await api<{ addConnection?: Link }>(path + '/connections', 'POST', {
          sourceDeviceId: source,
          sourceInterface: value('sourceInterface'),
          targetDeviceId: Number(value('targetDeviceId')),
          targetInterface: value('targetInterface'),
        })
        if (!result.addConnection) throw new Error('Check the devices and interface names.')
      } else if (editor.kind === 'configuration') {
        const deviceIds = form.getAll('devices').map(Number)
        if (!deviceIds.length) throw new Error('Choose at least one target device.')
        await api(path + '/configurations', 'POST', {
          name: value('name'),
          configurationType: type,
          deviceIds,
          parameters: parameters(type, form),
        })
      } else if (editor.kind === 'delete') await api(editor.path, 'DELETE')
      done(id)
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }
  if (editor.kind === 'details')
    return (
      <Dialog title={editor.data.name} close={close}>
        <div className="dialog-content">
          <h3>{configTypes[editor.data.configurationType]} parameters</h3>
          <pre>{JSON.stringify(editor.data.parameters, null, 2)}</pre>
          <h3>Target devices</h3>
          {!editor.data.targets.length && <p>No targets found.</p>}
          {editor.data.targets.map((t) => (
            <div key={t.id} className="target">
              <strong>
                {devices.find((d) => d.id === t.deviceId)?.hostname || 'Device #' + t.deviceId}
              </strong>
              <small>
                {t.validatedAt ? new Date(t.validatedAt).toLocaleString('en-GB') : 'Not checked'}
              </small>
              {t.validationStatus === 'VALID' && <span className="success">Valid</span>}
              {t.validationErrors?.map((err) => (
                <p className="danger" key={err}>
                  {err}
                </p>
              ))}
            </div>
          ))}
        </div>
      </Dialog>
    )
  return (
    <Dialog title={title} close={close} busy={busy}>
      <form onSubmit={submit}>
        <div className="fields">
          {editor.kind === 'delete' && (
            <p className="wide">
              Delete <strong>{editor.name}</strong>? This action cannot be undone.
            </p>
          )}
          {editor.kind === 'network' && (
            <>
              <label className="wide">
                Network name
                <input name="name" required defaultValue={net?.name} placeholder="Office LAN" />
              </label>
              <label className="wide">
                Description
                <textarea
                  name="description"
                  rows={3}
                  required
                  defaultValue={net?.description}
                  placeholder="What is this network used for?"
                />
              </label>
            </>
          )}
          {editor.kind === 'device' && (
            <>
              <label>
                Hostname
                <input
                  required
                  minLength={5}
                  name="hostname"
                  defaultValue={device?.hostname}
                  placeholder="SW-01"
                />
              </label>
              <label>
                Device type
                <select name="deviceType" defaultValue={device?.deviceType || 'L2_SWITCH'}>
                  {Object.entries(types).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                IPv4 address
                <input
                  name="ipAddress"
                  pattern={ip}
                  required
                  placeholder="192.168.1.2"
                  defaultValue={device?.ipAddress}
                />
              </label>
              <label>
                SSH port
                <input {...number()} name="sshPort" defaultValue={device?.sshPort ?? 22} required />
              </label>
              <label>
                SSH username
                <input name="sshUserName" autoComplete="off" defaultValue={device?.sshUsername} required />
              </label>
              <label>
                SSH password
                <input
                  name="sshPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder={device ? 'Leave unchanged' : ''}
                  required={!device}
                />
              </label>
            </>
          )}
          {editor.kind === 'connection' && (
            <>
              <label>
                Source device
                <select name="sourceDeviceId" value={source} onChange={(e) => setSource(+e.target.value)}>
                  {devices.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.hostname}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Source interface
                <input name="sourceInterface" placeholder="Gi0/1" required />
              </label>
              <label>
                Target device
                <select required name="targetDeviceId">
                  {devices
                    .filter((d) => d.id !== source)
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.hostname}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Target interface
                <input name="targetInterface" placeholder="Gi0/2" required />
              </label>
              <small className="wide">
                {links.length ? 'Choose unused interfaces. ' : ''}Use interface names such as Gi0/1 or
                FastEthernet0/1.
              </small>
            </>
          )}
          {editor.kind === 'configuration' && (
            <>
              <label>
                Name
                <input name="name" required placeholder="Staff network" />
              </label>
              <label>
                Configuration type
                <select
                  name="configurationType"
                  value={type}
                  onChange={(e) => {
                    setType(e.target.value)
                    setError('')
                  }}
                >
                  {Object.entries(configTypes).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <Parameters type={type} key={type} />
              <fieldset className="wide">
                <legend>Target devices</legend>
                {!targets.length && (
                  <small>
                    No compatible devices. Add a {capabilities[type].map((t) => types[t]).join(' or ')}{' '}
                    first.
                  </small>
                )}
                {targets.map((d) => (
                  <label key={d.id} className="choice">
                    <input type="checkbox" name="devices" value={d.id} />
                    {d.hostname}
                    <small>{d.ipAddress}</small>
                  </label>
                ))}
              </fieldset>
            </>
          )}
          {error && (
            <div role="alert" className="wide">
              {error}
            </div>
          )}
        </div>
        <div className="dialog-actions">
          <button type="button" className="secondary" disabled={busy} onClick={close}>
            Cancel
          </button>
          <button
            className={editor.kind === 'delete' ? 'destructive' : 'primary'}
            disabled={busy || (editor.kind === 'configuration' && !targets.length)}
          >
            {busy
              ? 'Saving…'
              : editor.kind === 'delete'
                ? 'Delete'
                : net || device
                  ? 'Save changes'
                  : title}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
