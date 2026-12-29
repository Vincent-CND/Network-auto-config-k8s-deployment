import { useState } from 'react'
import { ArrowRight, Send } from 'lucide-react'
import { type Config, type Network, errorText } from './api'
import { Dialog, configTypes } from './Forms'
import { StatusBadge } from './DeploymentHistory'
import { deployConfigurations, type DeploymentReceipt } from './deployments'

type Props = {
  network: Network
  configs: Config[]
  deviceName: (id: number) => string
  close: () => void
  showHistory: () => void
}

export function DeploymentReview({ network, configs, deviceName, close, showHistory }: Props) {
  const [running, setRunning] = useState(false)
  const [receipt, setReceipt] = useState<DeploymentReceipt[]>()
  const [error, setError] = useState('')

  // Chỉ gửi POST sau khi người dùng đã xem lại danh sách và xác nhận.
  async function deploy() {
    setRunning(true)
    try {
      const result = await deployConfigurations(
        network.id,
        configs.map((config) => config.id),
      )
      setReceipt(result)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setRunning(false)
    }
  }

  return (
    <Dialog title={receipt ? 'Deployment results' : 'Review deployment'} close={close} busy={running}>
      <div className="dialog-content">
        <h3>{network.name}</h3>
        {receipt ? (
          <ul className="deploy-list">
            {receipt.map((deployment) => (
              <li key={deployment.id}>
                <strong>
                  #{deployment.id} · {configs.find((c) => c.id === deployment.configurationId)?.name}
                </strong>
                <StatusBadge status={deployment.status} />
                {deployment.results.map((result) => (
                  <small key={result.deviceId}>
                    {deviceName(result.deviceId)} · {result.error || result.status}
                  </small>
                ))}
              </li>
            ))}
          </ul>
        ) : (
          <>
            <ul className="deploy-list">
              {configs.map((config) => (
                <li key={config.id}>
                  <strong>{config.name}</strong>
                  {configTypes[config.configurationType]}
                  <small>{config.targets.map((t) => deviceName(t.deviceId)).join(', ')}</small>
                </li>
              ))}
            </ul>
            {error ? (
              <div role="alert">{error} Check History before starting another deployment.</div>
            ) : running ? (
              <div role="status">
                <p>Deploying configurations. Keep this window open while Ansible runs.</p>
                <div className="skeleton" />
              </div>
            ) : (
              <div className="deployment-notice">
                Ansible will apply these configurations to the listed devices over SSH. This can change
                network connectivity.
              </div>
            )}
          </>
        )}
      </div>
      <div className="dialog-actions">
        <button className="secondary" disabled={running} onClick={close}>
          {receipt || error ? 'Close' : 'Cancel'}
        </button>
        {receipt || error ? (
          <button className="primary" onClick={showHistory}>
            View history <ArrowRight />
          </button>
        ) : (
          <button className="primary" onClick={deploy} disabled={running}>
            <Send />
            {running ? 'Deploying…' : 'Deploy now'}
          </button>
        )}
      </div>
    </Dialog>
  )
}
