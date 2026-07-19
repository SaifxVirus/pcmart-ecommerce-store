// Simple: Admin panel to list and manage registered accounts
import React from 'react'
import NavBar from '../components/NavBar'
import { useAuth } from '../components/AuthContext'
import { useAdminActivityQuery, useAdminStatsQuery, useDeleteSecureAccountMutation, useSecureAccountsQuery, useUpdateSecureAccountRoleMutation } from '../api/hooks'

export default function AdminAccounts() {
  const { user, loading } = useAuth()
  const enabled = !loading && user?.role === 'admin'

  const accountsQuery = useSecureAccountsQuery(enabled)
  const statsQuery = useAdminStatsQuery(enabled)
  const activityQuery = useAdminActivityQuery(enabled)
  const deleteAccountMutation = useDeleteSecureAccountMutation()
  const updateRoleMutation = useUpdateSecureAccountRoleMutation()

  function maskVal(s: string | undefined) {
    if (!s) return ''
    if (s.length <= 6) return s
    return `${s.slice(0, 3)}...${s.slice(-3)}`
  }

  if (!loading && user?.role !== 'admin') {
    return (
      <div>
        <NavBar />
        <div style={{ maxWidth: 900, margin: '40px auto', padding: '0 18px' }}>
          <h2 style={{ margin: 0 }}>Forbidden</h2>
          <div style={{ marginTop: 12, color: 'rgba(255,255,255,.66)' }}>You must be an admin to view this page.</div>
        </div>
      </div>
    )
  }

  const loadingPage = accountsQuery.isLoading || statsQuery.isLoading || activityQuery.isLoading
  const error = (accountsQuery.error as any)?.message || (statsQuery.error as any)?.message || (activityQuery.error as any)?.message

  const accounts = accountsQuery.data ?? []
  const activity = activityQuery.data ?? []
  const stats = statsQuery.data

  return (
    <div>
      <NavBar />
      <div style={{ maxWidth: 1200, margin: '24px auto', padding: '0 18px' }}>
        <h2 style={{ margin: 0, fontSize: 26 }}>Registered accounts</h2>
        <p style={{ marginTop: 8, color: 'rgba(255,255,255,.66)' }}>Secure list of registered users and tokens.</p>

        {stats ? (
          <div style={{ marginTop: 18, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {(() => {
              const fmt = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
              return (
                <>
                  <div className="surface surface-sm" style={{ padding: 12, minWidth: 180 }}>
                    <div style={{ color: 'var(--muted)', fontSize: 13 }}>Total revenue</div>
                    <div style={{ fontWeight: 900, marginTop: 6 }}>{fmt.format(stats.revenue || 0)}</div>
                  </div>
                  <div className="surface surface-sm" style={{ padding: 12, minWidth: 160 }}>
                    <div style={{ color: 'var(--muted)', fontSize: 13 }}>Total orders</div>
                    <div style={{ fontWeight: 900, marginTop: 6 }}>{stats.ordersCount}</div>
                  </div>
                  <div className="surface surface-sm" style={{ padding: 12, minWidth: 200 }}>
                    <div style={{ color: 'var(--muted)', fontSize: 13 }}>Customers</div>
                    <div style={{ fontWeight: 900, marginTop: 6 }}>{stats.customersCount}</div>
                  </div>
                  <div className="surface surface-sm" style={{ padding: 12, minWidth: 200 }}>
                    <div style={{ color: 'var(--muted)', fontSize: 13 }}>Top product</div>
                    <div style={{ fontWeight: 900, marginTop: 6 }}>{stats.topProduct ? `${stats.topProduct.name} (${stats.topProduct.quantity})` : 'N/A'}</div>
                  </div>
                </>
              )
            })()}
          </div>
        ) : null}

        {loadingPage ? (
          <div style={{ marginTop: 18, color: 'rgba(255,255,255,.66)' }}>Loading…</div>
        ) : error ? (
          <div style={{ marginTop: 18, color: '#ffb4b4' }}>{error}</div>
        ) : accounts.length === 0 ? (
          <div style={{ marginTop: 18, color: 'rgba(255,255,255,.66)' }}>No accounts recorded.</div>
        ) : (
          <>
            {activity.length > 0 ? (
              <div className="surface surface-sm" style={{ marginTop: 18, padding: 14 }}>
                <div style={{ color: 'var(--muted)', marginBottom: 12 }}>Recent activity</div>
                <div style={{ display: 'grid', gap: 10 }}>
                  {activity.slice(0, 5).map((log) => (
                    <div key={log.id} className="surface surface-sm" style={{ padding: 10 }}>
                      <div style={{ fontWeight: 700 }}>{log.entity} {log.action}</div>
                      <div style={{ color: 'var(--muted)', fontSize: 13 }}>{new Date(log.createdAt).toLocaleString()}</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div style={{ marginTop: 18, display: 'grid', gap: 12 }}>
              {accounts.map((a) => {
              const isSelf = user?.email === a.email

              return (
                <div key={a.userId + a.specialToken} className="surface surface-sm" style={{ padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 900 }}>{maskVal(a.email)}</div>
                      <div style={{ color: 'rgba(255,255,255,.66)', fontSize: 13 }}>{a.role} • {new Date(a.createdAt).toLocaleString()}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <div style={{ fontFamily: 'monospace', background: 'rgba(0,0,0,.25)', padding: '6px 10px', borderRadius: 8, color: 'white' }}>{maskVal(a.specialToken)}</div>
                      {!isSelf ? (
                        <select
                          value={a.role}
                          onChange={async (e) => {
                            const nextRole = e.target.value
                            try {
                              await updateRoleMutation.mutateAsync({ userId: a.userId, role: nextRole })
                            } catch (err: any) {
                              alert(err?.response?.data?.message || 'Failed to update role')
                            }
                          }}
                          disabled={updateRoleMutation.isPending || deleteAccountMutation.isPending}
                          style={{
                            background: 'rgba(255,255,255,.05)',
                            color: 'white',
                            border: '1px solid rgba(255,255,255,.08)',
                            borderRadius: 8,
                            padding: '6px 10px',
                          }}
                        >
                          <option value="customer">customer</option>
                          <option value="admin">admin</option>
                        </select>
                      ) : (
                        <div style={{ color: 'rgba(255,255,255,.8)', padding: '6px 10px', borderRadius: 8, background: 'rgba(255,255,255,.03)' }}>{a.role}</div>
                      )}

                      {a.role !== 'admin' ? (
                        <button
                          onClick={async () => {
                            if (!confirm('Delete this user? This cannot be undone.')) return
                            try {
                              await deleteAccountMutation.mutateAsync({ userId: a.userId })
                            } catch (err: any) {
                              alert(err?.response?.data?.message || 'Failed to delete user')
                            }
                          }}
                          disabled={deleteAccountMutation.isPending || updateRoleMutation.isPending}
                          style={{ background: 'transparent', border: '1px solid rgba(255,255,255,.08)', padding: '6px 10px', borderRadius: 8, color: '#ffb4b4', cursor: deleteAccountMutation.isPending ? 'not-allowed' : 'pointer' }}
                        >
                          Delete
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              )
            })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
