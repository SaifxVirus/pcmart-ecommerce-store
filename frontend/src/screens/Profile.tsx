// Simple: User profile screen
import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import NavBar from '../components/NavBar'
import { useAuth } from '../components/AuthContext'
import { useDeleteAccountMutation, useUpdateProfileMutation } from '../api/hooks'

export default function Profile() {
  const { user, refreshMe, logout } = useAuth()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')

  const [error, setError] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    setName(user.name)
    setEmail(user.email)
    setTheme(user.theme || 'dark')
  }, [user])

  const profileMutation = useUpdateProfileMutation()
  const deleteAccountMutation = useDeleteAccountMutation()
  const navigate = useNavigate()
  const saving = profileMutation.isPending
  const deleting = deleteAccountMutation.isPending

  const canSave = useMemo(() => {
    return name.trim().length > 0 && email.trim().length > 0 && !saving && !deleting
  }, [name, email, saving, deleting])

  async function onSave(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return

    setError(null)
    setMsg(null)
    try {
      const payload: Record<string, string> = {
        name: name.trim(),
        email: email.trim(),
        theme,
      }
      if (password.trim()) {
        payload.password = password
      }

      await profileMutation.mutateAsync(payload)
      setMsg('Profile updated successfully.')
      setPassword('')
      await refreshMe()
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to save profile')
    }
  }

  async function onDeleteAccount() {
    if (!user) return
    setError(null)
    setMsg(null)

    const confirmed = window.confirm(
      'Delete your account? This action is permanent and cannot be undone.',
    )
    if (!confirmed) return

    try {
      await deleteAccountMutation.mutateAsync()
      logout()
      navigate('/login')
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to delete account')
    }
  }

  return (
    <div>
      <NavBar />
      <div style={{ maxWidth: 560, margin: '40px auto', padding: '0 18px' }}>
        <h2 style={{ margin: 0, fontSize: 26, letterSpacing: '-.01em' }}>My Profile</h2>

        {!user ? (
          <div style={{ marginTop: 14, color: 'rgba(255,255,255,.66)' }}>Please sign in.</div>
        ) : (
          <>
            {error ? <div style={{ marginTop: 12, color: '#ffb4b4' }}>{error}</div> : null}
            {msg ? <div style={{ marginTop: 12, color: 'rgba(255,255,255,.9)' }}>{msg}</div> : null}

            <form
              onSubmit={onSave}
              className="surface"
              style={{
                marginTop: 18,
                display: 'grid',
                gap: 12,
                padding: 18,
              }}
            >
              <label className="formField">
                <span>Name</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  type="text"
                  className="formInput"
                />
              </label>

              <label className="formField">
                <span>Email</span>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  className="formInput"
                />
              </label>

              <label className="formField">
                <span>New Password (optional)</span>
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  className="formInput"
                />
              </label>

              <label className="formField">
                <span>Theme preference</span>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as 'dark' | 'light')}
                  className="formSelect"
                >
                  <option value="dark">Dark</option>
                  <option value="light">Light</option>
                </select>
              </label>

              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  disabled={!canSave}
                  type="submit"
                  className="primaryBtn"
                  style={{
                    opacity: !canSave ? 0.7 : 1,
                    cursor: !canSave ? 'not-allowed' : 'pointer',
                  }}
                >
                  {saving ? 'Saving…' : 'Save changes'}
                </button>

                <button
                  type="button"
                  onClick={logout}
                  className="secondaryBtn"
                >
                  Logout
                </button>

                <button
                  type="button"
                  onClick={onDeleteAccount}
                  className="dangerBtn"
                  disabled={deleting}
                >
                  {deleting ? 'Deleting…' : 'Delete account'}
                </button>
              </div>

              <div style={{ color: 'rgba(255,255,255,.66)', fontSize: 12 }}>
                Role: <b style={{ color: 'rgba(255,255,255,.9)' }}>{user.role}</b>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  )
}

