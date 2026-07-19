// Simple: Shipping / checkout screen
import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../components/CartContext'
import { useCreateOrderMutation } from '../api/hooks'

import NavBar from '../components/NavBar'

export default function Shipping() {
  const navigate = useNavigate()
  const { refreshCart } = useCart()
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'pay_at_delivery' | 'card'>('pay_at_delivery')
  const [error, setError] = useState<string | null>(null)

  const createOrderMutation = useCreateOrderMutation()
  const loading = createOrderMutation.isPending
  const canSubmit = useMemo(() => address.trim().length > 0 && phone.trim().length > 0, [address, phone])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit) return

    setError(null)
    try {
      await createOrderMutation.mutateAsync({ address, phone, paymentMethod })
      refreshCart().catch(() => {})
      navigate('/orders')
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to place order')
    }
  }

  return (
    <div>
      <NavBar />
      <div style={{ maxWidth: 560, margin: '40px auto', padding: '0 18px' }}>
        <h2 style={{ margin: 0, fontSize: 26, letterSpacing: '-.01em' }}>Shipping details</h2>
        <p style={{ marginTop: 8, color: 'rgba(255,255,255,.66)', lineHeight: 1.6 }}>
          Enter your address and phone number to complete checkout.
        </p>

        <form
          onSubmit={handleSubmit}
          style={{
            marginTop: 18,
            padding: 18,
            borderRadius: 18,
            border: '1px solid rgba(255,255,255,.10)',
            background: 'rgba(255,255,255,.03)',
            display: 'grid',
            gap: 14,
          }}
        >
          <label style={{ display: 'grid', gap: 8 }}>
            <span style={{ color: 'rgba(255,255,255,.7)', fontSize: 13 }}>Shipping address</span>
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={4}
              required
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: 12,
                border: '1px solid rgba(255,255,255,.14)',
                background: 'rgba(0,0,0,.25)',
                color: 'white',
                resize: 'vertical',
              }}
            />
          </label>

          <label style={{ display: 'grid', gap: 8 }}>
            <span style={{ color: 'rgba(255,255,255,.7)', fontSize: 13 }}>Phone number</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
              type="tel"
              inputMode="numeric"
              pattern="\d*"
              required
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: 12,
                border: '1px solid rgba(255,255,255,.14)',
                background: 'rgba(0,0,0,.25)',
                color: 'white',
              }}
            />
          </label>

          <div style={{ display: 'grid', gap: 8 }}>
            <span style={{ color: 'rgba(255,255,255,.7)', fontSize: 13 }}>Payment method</span>
            <div style={{ display: 'flex', gap: 12 }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <input type="radio" name="payment" value="pay_at_delivery" checked={paymentMethod === 'pay_at_delivery'} onChange={() => setPaymentMethod('pay_at_delivery')} />
                <span>Pay at delivery</span>
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <input type="radio" name="payment" value="card" checked={paymentMethod === 'card'} onChange={() => setPaymentMethod('card')} />
                <span>Card (online)</span>
              </label>
            </div>
          </div>

          {error ? <div style={{ color: '#ffb4b4' }}>{error}</div> : null}

          <button
            type="submit"
            disabled={!canSubmit || loading}
            style={{
              border: 'none',
              cursor: !canSubmit || loading ? 'not-allowed' : 'pointer',
              padding: '12px 18px',
              borderRadius: 999,
              background: 'linear-gradient(145deg, var(--brand), var(--brand2))',
              color: '#111',
              fontWeight: 900,
              opacity: !canSubmit || loading ? 0.7 : 1,
            }}
          >
            {loading ? 'Placing order…' : 'Place order'}
          </button>
        </form>
      </div>
    </div>
  )
}
