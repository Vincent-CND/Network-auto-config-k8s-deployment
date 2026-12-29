import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, KeyRound, Mail, UserRound } from 'lucide-react'
import { Landing } from './Landing'
import { Dialog } from './Forms'
import { Workspace } from './Workspace'
import { login, logout, register, hasSession, errorText } from './api'

export default function App() {
  const [loggedIn, setLoggedIn] = useState(hasSession)
  const [authOpen, setAuthOpen] = useState(false)
  const [signup, setSignup] = useState(false)
  const [username, setUsername] = useState('')
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  useEffect(() => {
    const expire = () => {
      setLoggedIn(false)
      setSignup(false)
      setAuthOpen(true)
      setMessage('')
      setError('Your session expired. Please sign in again.')
    }
    window.addEventListener('sessionexpired', expire)
    return () => window.removeEventListener('sessionexpired', expire)
  }, [])
  function openAuth(createAccount: boolean) {
    setSignup(createAccount)
    setVisible(false)
    setMessage('')
    setError('')
    setAuthOpen(true)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    const name = username.trim()
    const password = String(data.get('password'))
    setMessage('')
    if (!name) return setError('Enter your username.')
    setBusy(true)
    setError('')
    try {
      if (signup) {
        await register(name, password, String(data.get('email')).trim())
        setSignup(false)
        setMessage('Registration submitted. Sign in with your new password.')
      } else {
        await login(name, password)
        setAuthOpen(false)
        window.history.replaceState(null, '', location.pathname + location.search)
        window.scrollTo(0, 0)
        setLoggedIn(true)
      }
      setVisible(false)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    setLoggedIn(false)
    setBusy(true)
    setMessage('')
    try {
      await logout()
    } catch {
      setAuthOpen(true)
      setError('Signed out locally. The server could not confirm sign-out.')
    } finally {
      setBusy(false)
    }
  }
  if (loggedIn) return <Workspace signOut={signOut} />
  return (
    <>
      <Landing signIn={() => openAuth(false)} register={() => openAuth(true)} />
      {authOpen && (
        <Dialog title={signup ? 'Create account' : 'Sign in'} close={() => setAuthOpen(false)} busy={busy}>
          <div className="auth-form">
            <p>{signup ? 'Set up your NetConfig workspace.' : 'Sign in to your network workspace.'}</p>
            <form key={String(signup)} onSubmit={submit}>
              <label>
                Username
                <span className="input-icon">
                  <UserRound />
                  <input
                    name="username"
                    autoComplete="username"
                    placeholder="Enter your username"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </span>
              </label>
              {signup && (
                <label>
                  Email address
                  <span className="input-icon">
                    <Mail />
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@company.com"
                      required
                    />
                  </span>
                </label>
              )}
              <label>
                Password
                <span className="input-icon">
                  <KeyRound />
                  <input
                    name="password"
                    type={visible ? 'text' : 'password'}
                    autoComplete={signup ? 'new-password' : 'current-password'}
                    placeholder={signup ? 'Create a password' : 'Enter your password'}
                    required
                  />
                  <button
                    type="button"
                    className="icon reveal"
                    aria-label={visible ? 'Hide password' : 'Show password'}
                    onClick={() => setVisible(!visible)}
                  >
                    {visible ? <EyeOff /> : <Eye />}
                  </button>
                </span>
              </label>
              {error && <div role="alert">{error}</div>}
              {message && (
                <div className="success" role="status">
                  {message}
                </div>
              )}
              <button className="primary" disabled={busy}>
                {busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'} <ArrowRight />
              </button>
            </form>
            <div className="switch">
              {signup ? 'Already have an account?' : 'New to NetConfig?'}{' '}
              <button
                className="text"
                disabled={busy}
                onClick={() => {
                  setSignup(!signup)
                  setVisible(false)
                  setError('')
                  setMessage('')
                }}
              >
                {signup ? 'Sign in' : 'Create account'}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  )
}
