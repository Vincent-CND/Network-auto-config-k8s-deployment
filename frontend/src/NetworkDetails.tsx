import { useEffect, useState } from 'react'
import { api, type Network } from './api'
import { Dialog } from './Forms'
import { Loading } from './Loading'

export function NetworkDetails({ network, close }: { network: Network; close: () => void }) {
  const [detail, setDetail] = useState<Network>()
  const [error, setError] = useState(false)

  useEffect(() => {
    let current = true
    api<{ queryNetworksId?: Network }>('/networks/' + network.id)
      .then(({ queryNetworksId }) => {
        if (!current) return
        if (queryNetworksId?.id === network.id) setDetail(queryNetworksId)
        else setError(true)
      })
      .catch(() => {
        if (current) setError(true)
      })
    return () => {
      current = false
    }
  }, [network.id])

  // Dùng dữ liệu từ GET /networks nếu API chi tiết tạm thời không phản hồi.
  const info = detail ?? network
  return (
    <Dialog title="Network details" close={close}>
      {!detail && !error ? (
        <Loading label="Loading network" />
      ) : (
        <div className="dialog-content">
          {error && <p role="alert">Could not load details. Showing the saved network list entry.</p>}
          <div>
            <h3>{info.name}</h3>
            <p>{info.description}</p>
          </div>
          <div>
            <small>Network ID</small>
            <br />
            <code>#{info.id}</code>
          </div>
          <div>
            <small>Created</small>
            <br />
            {new Date(info.createdAt).toLocaleString('en-GB')}
          </div>
        </div>
      )}
    </Dialog>
  )
}
