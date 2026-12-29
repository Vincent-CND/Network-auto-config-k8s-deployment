import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  CircleX,
  History,
  Activity,
  RefreshCw,
  TriangleAlert,
} from 'lucide-react'
import { errorText, type Config, type Network } from './api'
import { configTypes, Dialog, types } from './Forms'
import {
  getDeploymentDetails,
  getHistory,
  type DeploymentStatus,
  type DeploymentDetails,
  type DeviceResult,
  type HistoryEntry,
  type HistoryFilters,
  type HistoryPage,
} from './deployments'
import { Loading } from './Loading'
import './history.css'

const statuses = {
  PENDING: { label: 'Pending', icon: CircleDashed, color: '' },
  RUNNING: { label: 'Running', icon: Activity, color: 'running' },
  SUCCESS: { label: 'Success', icon: CheckCircle2, color: 'good' },
  PARTIAL_SUCCESS: { label: 'Partial success', icon: TriangleAlert, color: 'partial' },
  FAILED: { label: 'Failed', icon: CircleX, color: 'bad' },
}

export function StatusBadge({ status }: { status: DeploymentStatus }) {
  const { label, icon: Icon, color } = statuses[status]
  return (
    <span className={'badge ' + color}>
      <Icon />
      {label}
    </span>
  )
}

function dateTime(value: string | null) {
  if (!value) return '—'
  return new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'medium' })
}

function duration(item: { startedAt: string | null; finishedAt: string | null }) {
  if (!item.startedAt || !item.finishedAt) return '—'
  const seconds = Math.round((Date.parse(item.finishedAt) - Date.parse(item.startedAt)) / 1000)
  if (seconds < 1) return '<1s'
  if (seconds < 60) return seconds + 's'
  return Math.floor(seconds / 60) + 'm ' + (seconds % 60) + 's'
}

const emptyFilters = { configurationId: '', status: '', days: '' }

export function DeploymentHistory({ network, configs }: { network: Network; configs: Config[] }) {
  const [filters, setFilters] = useState<HistoryFilters>(emptyFilters)
  const [page, setPage] = useState(1)
  const [history, setHistory] = useState<HistoryPage>()
  const [selected, setSelected] = useState<HistoryEntry>()
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')
  const refresh = () => setVersion((v) => v + 1)

  // Khi đổi bộ lọc, bắt đầu lại từ trang 1 vì số trang có thể giảm.
  function changeFilters(next: HistoryFilters) {
    setFilters(next)
    setPage(1)
  }

  useEffect(() => {
    let current = true
    setError('')
    setHistory(undefined)
    getHistory(network.id, filters, page)
      .then((data) => {
        if (!current) return
        // Khi làm mới, các bản ghi cũ có thể đã nằm ngoài khoảng thời gian đang lọc.
        if (page > 1 && data.deployments.length === 0) setPage(1)
        else setHistory(data)
      })
      .catch((err) => {
        if (current) setError(errorText(err))
      })
    // Bỏ qua phản hồi cũ nếu người dùng đổi network, bộ lọc hoặc trang quá nhanh.
    return () => {
      current = false
    }
  }, [network.id, filters, page, version])

  function closeDetails() {
    setSelected(undefined)
    // Trạng thái có thể thay đổi trong lúc đang mở hộp chi tiết.
    if (selected?.status === 'RUNNING' || selected?.status === 'PENDING') refresh()
  }

  const filtered = filters.status || filters.days || filters.configurationId
  return (
    <>
      <div className="page-title">
        <div>
          <h1>Deployment history</h1>
          <p>{network.name}</p>
        </div>
        <button className="secondary" onClick={refresh}>
          <RefreshCw />
          Refresh
        </button>
      </div>
      <section className="card inventory history">
        <div className="toolbar">
          <select
            aria-label="Configuration"
            value={filters.configurationId}
            onChange={(e) => changeFilters({ ...filters, configurationId: e.target.value })}
          >
            <option value="">All configurations</option>
            {configs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} (#{c.id})
              </option>
            ))}
          </select>
          <select
            aria-label="Deployment status"
            value={filters.status}
            onChange={(e) => changeFilters({ ...filters, status: e.target.value })}
          >
            <option value="">All statuses</option>
            {Object.entries(statuses).map(([status, info]) => (
              <option key={status} value={status}>
                {info.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Time range"
            value={filters.days}
            onChange={(e) => changeFilters({ ...filters, days: e.target.value })}
          >
            <option value="">All time</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
          {filtered && (
            <button className="text" onClick={() => changeFilters(emptyFilters)}>
              Clear filters
            </button>
          )}
        </div>
        {error ? (
          <div role="alert">
            {error}{' '}
            <button className="text" onClick={refresh}>
              Try again
            </button>
          </div>
        ) : !history ? (
          <Loading label="Loading history" />
        ) : history.pagination.total === 0 ? (
          <div className="empty">
            <History />
            <h2>{filtered ? 'No matching deployments' : 'No deployments yet'}</h2>
            <p>
              {filtered
                ? 'Try another configuration, status or time range.'
                : 'Deployments for this network will appear here. Validation alone does not create a deployment.'}
            </p>
            {filtered ? (
              <button className="secondary" onClick={() => changeFilters(emptyFilters)}>
                Show all deployments
              </button>
            ) : (
              <button className="secondary" onClick={refresh}>
                Refresh history
              </button>
            )}
          </div>
        ) : (
          <HistoryTable history={history} open={setSelected} changePage={setPage} />
        )}
      </section>
      {selected && <DeploymentDialog entry={selected} close={closeDetails} />}
    </>
  )
}

type TableProps = {
  history: HistoryPage
  open: (entry: HistoryEntry) => void
  changePage: (page: number) => void
}

function HistoryTable({ history, open, changePage }: TableProps) {
  const { page, pageSize, total } = history.pagination
  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, total)
  return (
    <>
      <div className="table-scroll">
        <table aria-label="Deployment history">
          <thead>
            <tr>
              <th>Configuration</th>
              <th>Status</th>
              <th>Devices</th>
              <th>Requested by</th>
              <th>Created</th>
              <th>Duration</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {history.deployments.map((entry) => (
              <tr key={entry.id}>
                <td>
                  <button className="inline" onClick={() => open(entry)}>
                    {entry.configurationName}
                  </button>
                  <small>
                    #{entry.id}{' '}
                    {entry.configurationType &&
                      ' · ' + (configTypes[entry.configurationType] ?? entry.configurationType)}
                  </small>
                </td>
                <td>
                  <StatusBadge status={entry.status} />
                </td>
                <td data-label="Devices">{entry.deviceCount}</td>
                <td data-label="Requested by">{entry.requestedByName}</td>
                <td data-label="Created">{dateTime(entry.createdAt)}</td>
                <td data-label="Duration">{duration(entry)}</td>
                <td>
                  <button
                    className="icon"
                    aria-label={'View deployment #' + entry.id}
                    onClick={() => open(entry)}
                  >
                    <ChevronRight />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="row history-pages">
        <small>
          {start}–{end} of {total}
        </small>
        <button
          className="icon"
          aria-label="Previous page"
          disabled={page === 1}
          onClick={() => changePage(page - 1)}
        >
          <ChevronLeft />
        </button>
        <button
          className="icon"
          aria-label="Next page"
          disabled={end >= total}
          onClick={() => changePage(page + 1)}
        >
          <ChevronRight />
        </button>
      </div>
    </>
  )
}

// Chi tiết dùng bản lưu lúc deploy để tên thiết bị và tham số không đổi theo dữ liệu hiện tại.
function DeploymentDialog({ entry, close }: { entry: HistoryEntry; close: () => void }) {
  const [data, setData] = useState<DeploymentDetails>()
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const refresh = () => setVersion((v) => v + 1)

  useEffect(() => {
    let current = true
    setError('')
    setData(undefined)
    getDeploymentDetails(entry.id)
      .then((details) => {
        if (current) setData(details)
      })
      .catch((err) => {
        if (current) setError(errorText(err))
      })
    return () => {
      current = false
    }
  }, [entry.id, version])

  return (
    <Dialog title={'Deployment #' + entry.id} close={close}>
      <div className="dialog-content history-details">
        {error ? (
          <div role="alert">
            {error}{' '}
            <button className="text" onClick={refresh}>
              Try again
            </button>
          </div>
        ) : !data ? (
          <Loading label="Loading deployment" />
        ) : (
          <>
            <div className="row">
              <h3>{entry.configurationName}</h3>
              <StatusBadge status={data.deployment.status} />
            </div>
            <dl>
              <dt>Requested by</dt>
              <dd>{entry.requestedByName}</dd>
              <dt>Created</dt>
              <dd>{dateTime(data.deployment.createdAt)}</dd>
              <dt>Started</dt>
              <dd>{dateTime(data.deployment.startedAt)}</dd>
              <dt>Finished</dt>
              <dd>{dateTime(data.deployment.finishedAt)}</dd>
              <dt>Duration</dt>
              <dd>{duration(data.deployment)}</dd>
            </dl>
            <details>
              <summary>Configuration parameters</summary>
              <pre>{JSON.stringify(data.deployment.configurationSnapshot.parameters ?? {}, null, 2)}</pre>
            </details>
            <div className="row">
              <h3>Device results ({data.results.length})</h3>
              <button className="text" onClick={refresh}>
                <RefreshCw />
                Refresh
              </button>
            </div>
            {data.results.length === 0 && <p>No device results yet.</p>}
            {data.results.map((result) => (
              <DeviceOutcome key={result.id} result={result} />
            ))}
          </>
        )}
      </div>
    </Dialog>
  )
}

function DeviceOutcome({ result }: { result: DeviceResult }) {
  const device = result.deviceSnapshot
  return (
    <section className="device-outcome">
      <div className="row">
        <strong>{device.hostname || 'Device #' + result.deviceId}</strong>
        <StatusBadge status={result.status} />
      </div>
      <small>
        {[device.ipAddress, types[device.deviceType] ?? device.deviceType, duration(result)]
          .filter(Boolean)
          .join(' · ')}
      </small>
      {result.stderr && <pre className="danger">{result.stderr}</pre>}
      {result.stdout && (
        <details>
          <summary>Ansible output</summary>
          <pre>{result.stdout}</pre>
        </details>
      )}
    </section>
  )
}
