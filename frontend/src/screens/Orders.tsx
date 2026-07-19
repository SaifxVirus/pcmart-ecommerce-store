// Simple: Orders screen showing user's orders (admin view includes all orders)
import React from 'react'
import NavBar from '../components/NavBar'
import { resolveImageUrl } from '../utils/image'
import { useOrdersQuery } from '../api/hooks'

export default function Orders() {
  const ordersQuery = useOrdersQuery()
  const orders = ordersQuery.data ?? []

  return (
    <div>
      <NavBar />
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 18px' }}>
        <h2 style={{ margin: 0, fontSize: 26, letterSpacing: '-.01em' }}>My orders</h2>
        <p style={{ marginTop: 8, color: 'rgba(255,255,255,.66)', lineHeight: 1.6 }}>
          Your recent orders and shipping details.
        </p>

        {ordersQuery.isLoading ? (
          <div style={{ marginTop: 18, color: 'rgba(255,255,255,.66)' }}>Loading…</div>
        ) : ordersQuery.isError ? (
          <div style={{ marginTop: 18, color: '#ffb4b4' }}>{(ordersQuery.error as any)?.message || 'Failed to load orders'}</div>
        ) : orders.length === 0 ? (
          <div style={{ marginTop: 18, color: 'rgba(255,255,255,.66)' }}>No orders yet.</div>
        ) : (
          <div style={{ marginTop: 18, display: 'grid', gap: 18 }}>
            {orders.map((order) => (
              <div
                key={order._id}
                style={{
                  borderRadius: 18,
                  border: '1px solid rgba(255,255,255,.10)',
                  background: 'rgba(255,255,255,.03)',
                  padding: 18,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontWeight: 900, fontSize: 16 }}>Order #{order._id}</div>
                    {order.buyerName ? (
                      <div style={{ marginTop: 6, color: 'rgba(255,255,255,.72)', fontSize: 13 }}>
                        Buyer: {order.buyerName}
                      </div>
                    ) : null}
                    <div style={{ marginTop: 4, color: 'rgba(255,255,255,.66)', fontSize: 13 }}>
                      {new Date(order.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div style={{ fontWeight: 900, fontSize: 18 }}>${Number(order.total).toFixed(2)}</div>
                </div>

                <div style={{ marginTop: 16, display: 'grid', gap: 12 }}>
                  <div>
                    <div style={{ color: 'rgba(255,255,255,.66)', fontSize: 13 }}>Shipping</div>
                    <div style={{ marginTop: 6 }}>{order.shipping.address}</div>
                    <div style={{ marginTop: 4 }}>{order.shipping.phone}</div>
                  </div>

                  <div style={{ display: 'grid', gap: 12 }}>
                    {order.items.map((item: any) => (
                      <div
                        key={`${order._id}-${item.productId}`}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'auto 1fr',
                          gap: 12,
                          alignItems: 'center',
                        }}
                      >
                        {item.imageUrl ? (
                          <img
                            src={resolveImageUrl(item.imageUrl)}
                            alt={item.name}
                            style={{ width: 90, height: 70, objectFit: 'cover', borderRadius: 14, border: '1px solid rgba(255,255,255,.10)' }}
                          />
                        ) : null}
                        <div>
                          <div style={{ fontWeight: 900 }}>{item.name}</div>
                          <div style={{ marginTop: 4, color: 'rgba(255,255,255,.66)', fontSize: 13 }}>
                            {item.quantity} × ${Number(item.price).toFixed(2)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
