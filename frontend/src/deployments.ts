import { api } from './api'

export type DeploymentStatus = 'PENDING' | 'RUNNING' | 'SUCCESS' | 'PARTIAL_SUCCESS' | 'FAILED'

type Deployment = {
  id: number
  configurationId: number
  requestedBy: number
  status: DeploymentStatus
  createdAt: string
  startedAt: string | null
  finishedAt: string | null
}

export type HistoryEntry = Deployment & {
  configurationName: string
  configurationType: string | null
  requestedByName: string
  deviceCount: number
}

export type HistoryPage = {
  deployments: HistoryEntry[]
  pagination: { page: number; pageSize: number; total: number }
}

export type HistoryFilters = { configurationId: string; status: string; days: string }

type DeploymentWithSnapshot = Deployment & {
  configurationSnapshot: {
    name: string
    configurationType: string
    parameters: Record<string, unknown>
  }
}

export type DeviceResult = {
  id: number
  deviceId: number
  deviceSnapshot: { hostname: string; ipAddress: string; deviceType: string }
  status: Exclude<DeploymentStatus, 'PARTIAL_SUCCESS'>
  stdout: string | null
  stderr: string | null
  startedAt: string | null
  finishedAt: string | null
}

export type DeploymentDetails = {
  deployment: DeploymentWithSnapshot
  results: DeviceResult[]
}

// Chỉ gửi bộ lọc đã chọn. Backend lọc trước khi lấy 10 dòng của trang hiện tại.
export function getHistory(networkId: number, filters: HistoryFilters, page: number) {
  const params = new URLSearchParams({ page: String(page), pageSize: '10' })
  if (filters.configurationId) params.set('configurationId', filters.configurationId)
  if (filters.status) params.set('status', filters.status)
  if (filters.days) {
    const dayInMs = 24 * 60 * 60 * 1000
    const from = new Date(Date.now() - Number(filters.days) * dayInMs)
    params.set('from', from.toISOString())
  }
  return api<HistoryPage>(`/networks/${networkId}/deployments?${params}`)
}

// Chỉ tải tham số và log thiết bị khi người dùng mở một lần triển khai.
export async function getDeploymentDetails(id: number): Promise<DeploymentDetails> {
  const [{ deployment }, { results }] = await Promise.all([
    api<{ deployment: DeploymentWithSnapshot }>(`/deployments/${id}`),
    api<{ results: DeviceResult[] }>(`/deployments/${id}/results`),
  ])
  return { deployment, results }
}

export type DeploymentReceipt = {
  id: number
  configurationId: number
  status: DeploymentStatus
  results: { deviceId: number; status: DeviceResult['status']; error: string | null }[]
}

// Backend xử lý từng thiết bị trước khi trả lời. HTTP 201 chỉ xác nhận đã tạo bản ghi.
export async function deployConfigurations(networkId: number, configurationIds: number[]) {
  const { deployments } = await api<{ deployments: DeploymentReceipt[] }>(
    `/networks/${networkId}/deployments`,
    'POST',
    { configurationIds },
  )
  return deployments
}
