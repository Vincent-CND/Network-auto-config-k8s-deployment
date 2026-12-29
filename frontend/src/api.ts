export type Session = { accessToken: string; refreshToken: string }
export type Profile = { name: string; email: string; role: string }
export type Network = { id: number; name: string; description: string; createdAt: string }
export type Device = {
  id: number
  hostname: string
  ipAddress: string
  deviceType: string
  sshUsername: string
  sshPort: number
}
export type Link = {
  id: number
  sourceDeviceId: number
  sourceInterface: string
  targetDeviceId: number
  targetInterface: string
}
export type Target = {
  id: number
  deviceId: number
  configurationId: number
  validationStatus: 'VALID' | 'INVALID' | 'NOT_VALIDATED'
  validationErrors: string[] | null
  validatedAt: string | null
}
export type Config = {
  id: number
  name: string
  configurationType: string
  parameters: Record<string, unknown>
  targets: Target[]
}
export type Validation = { valid: boolean; missingTargets: number[]; results: Target[] }
export type Inventory = { devices: Device[]; links: Link[]; configs: Config[] }

const baseUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/+$/, '')
const sessionKey = 'netconfig.session'
export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Try again.'

function readSession(): Session | null {
  try {
    const data = JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null')
    return data?.accessToken && data?.refreshToken ? data : null
  } catch {
    return null
  }
}

let session = readSession()
export const hasSession = () => !!session

function save(value: Session | null) {
  session = value
  try {
    if (value) sessionStorage.setItem(sessionKey, JSON.stringify(value))
    else sessionStorage.removeItem(sessionKey)
  } catch {
    /* Continue with the in-memory session. */
  }
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

async function request<T>(path: string, method: string, body?: unknown, token?: string): Promise<T> {
  // Một deployment có thể chạy lâu hơn giới hạn 15 giây của request thông thường.
  const deploying = method === 'POST' && path.endsWith('/deployments')
  let response: Response
  try {
    response = await fetch(baseUrl + path, {
      method,
      signal: deploying ? undefined : AbortSignal.timeout(15000),
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Cannot reach the API. Check the server and your connection.')
  }
  const data = await response.json().catch(() => null)
  if (deploying && response.status === 422) {
    const errors = data?.results?.flatMap((t: Target) => t.validationErrors ?? []) ?? []
    throw new Error(
      ['Validation failed. Check your targets and validate again.', ...new Set(errors)].join(' '),
    )
  }
  if (!response.ok || !data || data.error) {
    const issue = data?.errors?.[0]
    let fallback = 'The server could not complete this request.'
    if (method === 'DELETE') {
      fallback = path.startsWith('/configurations/')
        ? 'The server could not delete this configuration. It is still in the list.'
        : 'Cannot delete this item. Check for related records first.'
    }
    throw new HttpError(
      response.status,
      issue ? issue.path.join('.') + ' — ' + issue.message : data?.message || fallback,
    )
  }
  if (
    data.message === 'Cannot delete network' ||
    data.message === 'Cannot logout' ||
    data.changes === null
  ) {
    throw new Error(data.message || 'The network could not be updated.')
  }
  for (const key of ['postConfigCall', 'addConnection', 'DeviceService']) {
    if (typeof data[key] === 'string') throw new Error(data[key])
  }
  return data
}

export async function register(username: string, password: string, email: string) {
  try {
    const result = await request<{ message: string }>('/register', 'POST', { username, password, email })
    if (result.message !== 'Created Successfully') throw new Error('Could not create your account.')
  } catch (error) {
    if (error instanceof HttpError && error.status === 409)
      throw new Error('That username or email is already in use.')
    throw error
  }
}

export async function login(username: string, password: string) {
  const result = await request<Session>('/login', 'POST', { username, password })
  if (!result.accessToken || !result.refreshToken) throw new Error('Incorrect username or password.')
  save(result)
}

export async function logout() {
  const token = session?.refreshToken
  save(null)
  if (token) await request('/logout', 'POST', { token })
}

let renewal: Promise<void> | null = null
async function refresh(active: Session) {
  try {
    const { newAccessToken } = await request<{ newAccessToken: string }>('/refreshAccess', 'POST', {
      token: active.refreshToken,
    })
    if (!newAccessToken) throw new HttpError(401, 'Session expired')
    if (session === active) save({ ...active, accessToken: newAccessToken })
  } catch (error) {
    if (session === active && error instanceof HttpError && [401, 403].includes(error.status)) {
      save(null)
      window.dispatchEvent(new Event('sessionexpired'))
    }
    throw error
  }
}

export async function api<T = unknown>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const active = session
  if (!active) throw new Error('Sign in to continue.')
  try {
    return await request<T>(path, method, body, active.accessToken)
  } catch (error) {
    if (!(error instanceof HttpError) || error.status !== 401) throw error
    if (active === session) {
      renewal ??= refresh(active).finally(() => {
        renewal = null
      })
      await renewal
    }
    if (session?.refreshToken !== active.refreshToken) throw error
    return request<T>(path, method, body, session.accessToken)
  }
}

export async function getInventory(id: number): Promise<Inventory> {
  const path = '/networks/' + id
  const [devices, links, configs] = await Promise.all([
    api<{ getDeviceInfo: Device[] }>(path + '/devices'),
    api<{ getConnection: Link[] }>(path + '/connections'),
    api<{ configurations: Config[] }>(path + '/configurations'),
  ])
  return { devices: devices.getDeviceInfo, links: links.getConnection, configs: configs.configurations }
}
