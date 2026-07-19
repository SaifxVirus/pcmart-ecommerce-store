// Simple: Login, registration, and password reset screens
import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import NavBar from '../components/NavBar'
import { useAuth } from '../components/AuthContext'
import { useCart } from '../components/CartContext'
import { useForgotPasswordMutation, useLoginMutation, useRegisterMutation, useResetPasswordMutation } from '../api/hooks'

export default function Login() {
  const navigate = useNavigate()

  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset'>('login')
  const [name, setName] = useState('')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [resetMsg, setResetMsg] = useState<string | null>(null)
  const [resetToken, setResetToken] = useState('')

  const canLogin = useMemo(() => email.trim().length > 0 && password.length > 0, [email, password])
  const canRegister = useMemo(
    () => name.trim().length > 0 && email.trim().length > 0 && password.length >= 8,
    [name, email, password],
  )

  const { refreshMe } = useAuth()
  const { refreshCart } = useCart()
  const loginMutation = useLoginMutation()
  const registerMutation = useRegisterMutation()
  const forgotMutation = useForgotPasswordMutation()
  const resetMutation = useResetPasswordMutation()

  const canRequestReset = useMemo(() => email.trim().length > 0, [email])
  const canResetSubmit = useMemo(() => resetToken.trim().length > 0 && password.length >= 8, [resetToken, password])

  async function onSubmitLogin(e: React.FormEvent) {
    e.preventDefault()
    if (!canLogin) return

    setError(null)
    try {
      const res = await loginMutation.mutateAsync({ email, password })
      localStorage.setItem('accessToken', res.accessToken)
      await refreshMe()
      await refreshCart()
      navigate('/')
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Login failed')
    }
  }

  async function onSubmitRegister(e: React.FormEvent) {
    e.preventDefault()
    if (!canRegister) return

    setError(null)
    try {
      await registerMutation.mutateAsync({ name, email, password, role: 'customer' })
      setMode('login')
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Registration failed')
    }
  }

  async function onSubmitForgot(e: React.FormEvent) {
    e.preventDefault()
    if (!canRequestReset) return
    setError(null)
    setResetMsg(null)
    try {
      const res = await forgotMutation.mutateAsync({ email })
      setResetMsg(res.message || 'If that email exists, a reset token was generated')
      if (res.resetToken) setResetToken(res.resetToken)
      setMode('reset')
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to request reset')
    }
  }

  async function onSubmitReset(e: React.FormEvent) {
    e.preventDefault()
    if (!canResetSubmit) return
    setError(null)
    try {
      await resetMutation.mutateAsync({ token: resetToken, password })
      setMode('login')
      setResetMsg('Password reset. You may now sign in.')
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to reset password')
    }
  }

  const isBusy = loginMutation.isPending || registerMutation.isPending || forgotMutation.isPending || resetMutation.isPending

  return (
    <div>
      <NavBar />
      <div style={{ maxWidth: 520, margin: '40px auto', padding: '0 18px' }}>
        <h2 style={{ margin: 0, fontSize: 26, letterSpacing: '-.01em' }}>
          {mode === 'login' ? 'Sign in' : 'Create account'}
        </h2>


        <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
          <button
            type="button"
            onClick={() => setMode('login')}
            style={{
              borderRadius: 999,
              padding: '9px 14px',
              border: '1px solid rgba(255,255,255,.14)',
              background: mode === 'login' ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.03)',
              color: 'white',
              cursor: 'pointer',
              fontWeight: 900,
              opacity: mode === 'login' ? 1 : 0.7,
            }}
          >
            Login
          </button>

          <button
            type="button"
            onClick={() => setMode('register')}
            style={{
              borderRadius: 999,
              padding: '9px 14px',
              border: '1px solid rgba(255,255,255,.14)',
              background: mode === 'register' ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.03)',
              color: 'white',
              cursor: 'pointer',
              fontWeight: 900,
              opacity: mode === 'register' ? 1 : 0.7,
            }}
          >
            Register
          </button>
        </div>

        <form
          onSubmit={
            mode === 'login' ? onSubmitLogin : mode === 'register' ? onSubmitRegister : mode === 'forgot' ? onSubmitForgot : onSubmitReset
          }
          style={{
            marginTop: 18,
            padding: 18,
            borderRadius: 18,
            border: '1px solid rgba(255,255,255,.10)',
            background: 'rgba(255,255,255,.03)',
          }}
        >
          <div style={{ display: 'grid', gap: 12 }}>
            {mode === 'register' ? (
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ color: 'rgba(255,255,255,.7)', fontSize: 13 }}>Name</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  type="text"
                  autoComplete="name"
                  required
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1px solid rgba(255,255,255,.14)',
                    outline: 'none',
                    background: 'rgba(0,0,0,.25)',
                    color: 'white',
                  }}
                />
              </label>
            ) : null}

            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ color: 'rgba(255,255,255,.7)', fontSize: 13 }}>Email</span>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                autoComplete="email"
                required
                style={{
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: '1px solid rgba(255,255,255,.14)',
                  outline: 'none',
                  background: 'rgba(0,0,0,.25)',
                  color: 'white',
                }}
              />
            </label>

            {mode !== 'forgot' ? (
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ color: 'rgba(255,255,255,.7)', fontSize: 13 }}>Password</span>
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  autoComplete="current-password"
                  required
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1px solid rgba(255,255,255,.14)',
                    outline: 'none',
                    background: 'rgba(0,0,0,.25)',
                    color: 'white',
                  }}
                />
              </label>
            ) : null}

            {mode === 'forgot' ? (
              <div style={{ color: 'rgba(255,255,255,.8)', fontSize: 13 }}>Enter your account email to receive a reset token.</div>
            ) : null}

            {mode === 'reset' ? (
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ color: 'rgba(255,255,255,.7)', fontSize: 13 }}>Reset token</span>
                <input
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  type="text"
                  required
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1px solid rgba(255,255,255,.14)',
                    outline: 'none',
                    background: 'rgba(0,0,0,.25)',
                    color: 'white',
                  }}
                />
              </label>
            ) : null}

            {error ? <div style={{ color: '#ffb4b4', fontSize: 13, marginTop: 4 }}>{error}</div> : null}

            {resetMsg ? <div style={{ color: 'rgba(180,255,180,.9)', fontSize: 13 }}>{resetMsg}</div> : null}

            <button
              disabled={
                isBusy ||
                (mode === 'login' ? !canLogin : mode === 'register' ? !canRegister : mode === 'forgot' ? !canRequestReset : !canResetSubmit)
              }
              type="submit"
              style={{
                marginTop: 6,
                cursor:
                  isBusy ||
                  (mode === 'login' ? !canLogin : mode === 'register' ? !canRegister : mode === 'forgot' ? !canRequestReset : !canResetSubmit)
                  ? 'not-allowed'
                  : 'pointer',
                border: 'none',
                padding: '10px 16px',
                borderRadius: 999,
                background: 'linear-gradient(145deg, var(--brand), var(--brand2))',
                color: '#111',
                fontWeight: 800,
                letterSpacing: '.03em',
                opacity:
                  isBusy ||
                  (mode === 'login' ? !canLogin : mode === 'register' ? !canRegister : mode === 'forgot' ? !canRequestReset : !canResetSubmit)
                  ? 0.7
                  : 1,
              }}
            >
              {isBusy
                ? 'Please wait…'
                : mode === 'login'
                ? 'Sign in'
                : mode === 'register'
                ? 'Create account'
                : mode === 'forgot'
                ? 'Send reset token'
                : 'Reset password'}
            </button>

            {mode === 'login' ? (
              <div style={{ marginTop: 8 }}>
                <button type="button" onClick={() => { setMode('forgot'); setError(null); }} style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,.8)', cursor: 'pointer' }}>
                  Forgot password?
                </button>
              </div>
            ) : null}

            {mode !== 'login' ? (
              <div style={{ marginTop: 8 }}>
                <button type="button" onClick={() => { setMode('login'); setError(null); }} style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,.8)', cursor: 'pointer' }}>
                  Back to sign in
                </button>
              </div>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  )
}

