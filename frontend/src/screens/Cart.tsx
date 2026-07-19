// Cart screen and item management
import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import NavBar from '../components/NavBar'
import { resolveImageUrl } from '../utils/image'
import { useCart } from '../components/CartContext'
import { useCartQuery, useRemoveCartItemMutation, useUpdateCartItemMutation } from '../api/hooks'

type Product = {
  _id: string
  name?: string
  price?: number
  imageUrl?: string
}

type CartItem = {
  productId: Product | string
  quantity: number
}

export default function Cart() {
  const [error, setError] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)
  const { refreshCart } = useCart()
  const navigate = useNavigate()

  const cartQuery = useCartQuery()
  const updateItemMutation = useUpdateCartItemMutation()
  const removeItemMutation = useRemoveCartItemMutation()

  const items: CartItem[] = cartQuery.data?.items ?? []
  const loading = cartQuery.isLoading
  const visibleItems = showAll ? items : items.slice(0, 3)

  const total = useMemo(() => {
    return items.reduce((sum, item) => {
      const product = item.productId
      const price = typeof product === 'object' && product !== null ? Number(product.price ?? 0) : 0
      return sum + price * (item.quantity ?? 0)
    }, 0)
  }, [items])

  async function updateQty(productId: string, quantity: number) {
    if (!productId) return
    setError(null)

    try {
      await updateItemMutation.mutateAsync({ productId, quantity })
      await refreshCart()
    } catch (err: any) {
      const message = err?.response?.data?.message
      setError(message || 'Failed to update cart item')
    }
  }

  async function removeItem(productId: string) {
    if (!productId) return
    setError(null)

    try {
      await removeItemMutation.mutateAsync({ productId })
      await refreshCart()
    } catch (err: any) {
      const message = err?.response?.data?.message
      setError(message || 'Failed to remove cart item')
    }
  }

  return (
    <div>
      <NavBar />
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 18px' }}>
        <h2 style={{ margin: 0, fontSize: 26, letterSpacing: '-.01em' }}>Cart</h2>

        {error ? <div style={{ marginTop: 12, color: '#ffb4b4' }}>{error}</div> : null}

        {loading ? (
          <div style={{ marginTop: 18, color: 'rgba(255,255,255,.66)' }}>Loading…</div>
        ) : items.length === 0 ? (
          <div style={{ marginTop: 18, color: 'rgba(255,255,255,.66)' }}>Your cart is empty.</div>
        ) : (
          <div style={{ marginTop: 16, display: 'grid', gap: 12 }}>
            {visibleItems.map((item) => {
              const product = item.productId
              const isProduct = typeof product === 'object' && product !== null
              const productId = isProduct ? product._id : (product as string)
              const productName = isProduct ? product.name ?? 'Product' : `Product ${product}`
              const productPrice = isProduct ? Number(product.price ?? 0) : 0

              return (
                <div
                  key={productId || String(item.productId)}
                  style={{
                    borderRadius: 18,
                    border: '1px solid rgba(255,255,255,.10)',
                    background: 'rgba(255,255,255,.03)',
                    padding: 14,
                    display: 'grid',
                    gridTemplateColumns: '120px 1fr auto',
                    gap: 14,
                    alignItems: 'center',
                  }}
                >
                  <div>
                    {isProduct && product.imageUrl ? (
                      <img
                        src={resolveImageUrl(product.imageUrl)}
                        alt={product.name ?? 'Product image'}
                        style={{ width: 110, height: 80, objectFit: 'cover', borderRadius: 14, border: '1px solid rgba(255,255,255,.10)' }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 110,
                          height: 80,
                          borderRadius: 14,
                          border: '1px dashed rgba(255,255,255,.16)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'rgba(255,255,255,.5)',
                          fontWeight: 800,
                        }}
                      >
                        No image
                      </div>
                    )}
                  </div>

                  <div>
                    <div style={{ fontWeight: 900 }}>{productName}</div>
                    <div style={{ marginTop: 6, color: 'rgba(255,255,255,.66)', fontSize: 13 }}>
                      {productPrice > 0 ? `$${productPrice.toFixed(2)} each` : 'Price unavailable'}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gap: 8, justifyItems: 'end' }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => productId && updateQty(productId, Math.max(1, item.quantity - 1))}
                        disabled={!productId || updateItemMutation.isPending}
                        style={{
                          ...qtyBtnStyle,
                          opacity: updateItemMutation.isPending ? 0.6 : 1,
                          cursor: updateItemMutation.isPending ? 'not-allowed' : 'pointer',
                        }}
                      >
                        -
                      </button>

                      <div style={{ minWidth: 34, textAlign: 'center', fontWeight: 900 }}>{item.quantity}</div>

                      <button
                        type="button"
                        onClick={() => productId && updateQty(productId, item.quantity + 1)}
                        disabled={!productId || updateItemMutation.isPending}
                        style={{
                          ...qtyBtnStyle,
                          opacity: updateItemMutation.isPending ? 0.6 : 1,
                          cursor: updateItemMutation.isPending ? 'not-allowed' : 'pointer',
                        }}
                      >
                        +
                      </button>
                    </div>

                    <div style={{ fontWeight: 900 }}>${(productPrice * item.quantity).toFixed(2)}</div>

                    <button
                      type="button"
                      onClick={() => productId && removeItem(productId)}
                      disabled={!productId || removeItemMutation.isPending}
                      style={removeBtnStyle}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )
            })}

            {items.length > 3 ? (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setShowAll((prev) => !prev)}
                  style={{
                    border: '1px solid rgba(255,255,255,.14)',
                    background: 'rgba(255,255,255,.05)',
                    color: 'white',
                    borderRadius: 999,
                    padding: '10px 16px',
                    cursor: 'pointer',
                  }}
                >
                  {showAll ? 'See less' : `See more (${items.length - 3})`}
                </button>
              </div>
            ) : null}

            <div style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => navigate('/shipping')}
                style={{
                  border: 'none',
                  borderRadius: 999,
                  padding: '12px 18px',
                  background: 'linear-gradient(145deg, var(--brand), var(--brand2))',
                  color: '#111',
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                Checkout
              </button>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, alignItems: 'center' }}>
                <div style={{ color: 'rgba(255,255,255,.66)' }}>Total</div>
                <div style={{ fontSize: 22, fontWeight: 950 }}>${total.toFixed(2)}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const qtyBtnStyle: React.CSSProperties = {
  border: '1px solid rgba(255,255,255,.14)',
  background: 'rgba(255,255,255,.04)',
  color: 'white',
  width: 34,
  height: 34,
  borderRadius: 10,
  cursor: 'pointer',
  fontWeight: 900,
}

const removeBtnStyle: React.CSSProperties = {
  border: '1px solid rgba(255,180,180,.28)',
  background: 'rgba(255,180,180,.08)',
  color: '#ffb4b4',
  padding: '8px 12px',
  borderRadius: 999,
  cursor: 'pointer',
  fontWeight: 800,
}
