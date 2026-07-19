// Simple: Home screen and featured product
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import NavBar from '../components/NavBar'
import { useCart } from '../components/CartContext'
import { useAddToCartMutation, useMostBoughtProductQuery, useProductsQuery } from '../api/hooks'

type Product = {
  _id: string
  name: string
  description?: string
  price: number
  imageUrl?: string
}

type AddToCartButtonProps = {
  productId: string
  refreshCart: () => Promise<void>
}

export default function Home() {
  const { refreshCart } = useCart()
  const { data: productsData, isLoading, error: productsError } = useProductsQuery({ page: 1, limit: 3 })
  const { data: topProduct, error: topProductError } = useMostBoughtProductQuery()

  const products = (productsData?.items ?? []) as Product[]
  const error = productsError?.message || topProductError ? 'Failed to load home data' : null

  return (
    <div>
      <NavBar />

      <main className="heroWrap">
        <section className="hero" aria-label="Hero">
          <div className="heroInner">
            <div>
              <div className="heroKicker">Performance gear</div>
              <h1 className="heroTitle">
                Built for <em>speed</em>
              </h1>
              <p className="heroSub">
                Premium tech, down-to-earth prices.
              </p>

              <div className="heroActions">
                <Link className="primaryBtn" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }} to="/products">
                  Explore products
                </Link>
              </div>
            </div>

            <div className="heroRight">
              <div className="statCard">
                <div className="statTop">
                  <div className="statIcon">🔥</div>
                  <div className="statLabel">Most bought</div>
                </div>
                <div>
                  <div className="statValue">{topProduct ? topProduct.name : 'No data'}</div>
                  <div className="statHint">
                    {topProduct ? `${topProduct.quantity} purchases` : 'No orders yet'}
                  </div>
                </div>
              </div>

              <div className="statCard">
                <div className="statTop">
                  <div className="statIcon">🛡️</div>
                  <div className="statLabel">Quality</div>
                </div>
                <div>
                  <div className="statValue">A+</div>
                  <div className="statHint">Curated materials and fast fulfillment.</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="sectionRow">
          {error ? (
            <div style={{ color: '#ffb4b4', marginTop: 12 }}>{error}</div>
          ) : null}
          <div className="grid">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="card">
                  <h3 style={{ opacity: 0.5 }}>Loading product…</h3>
                  <p style={{ opacity: 0.5 }}>Please wait while we load curated items.</p>
                </div>
              ))
            ) : (
              products.map((product) => (
                <div key={product._id} className="card" style={{ minHeight: 244, display: 'grid', gap: 14 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div
                        style={{
                          width: 46,
                          height: 46,
                          borderRadius: 14,
                          background: 'rgba(255,255,255,.06)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'rgba(255,255,255,.7)',
                          fontWeight: 800,
                        }}
                      >
                        {product.name.charAt(0)}
                      </div>
                      <div>
                        <h3 style={{ margin: 0 }}>{product.name}</h3>
                        <div style={{ color: 'rgba(255,255,255,.66)', fontSize: 13, marginTop: 6 }}>${product.price.toFixed(2)}</div>
                      </div>
                    </div>
                    <p style={{ marginTop: 14, color: 'rgba(255,255,255,.75)', lineHeight: 1.6 }}>
                      {product.description ? product.description : 'Fast shipping and premium support included.'}
                    </p>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <span className="badge" style={{ padding: '10px 14px' }}>
                      <i /> Featured
                    </span>
                    <AddToCartButton productId={product._id} refreshCart={refreshCart} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

function AddToCartButton({ productId, refreshCart }: AddToCartButtonProps) {
  const [msg, setMsg] = useState<string | null>(null)
  const addToCartMutation = useAddToCartMutation()

  async function add() {
    setMsg(null)
    try {
      await addToCartMutation.mutateAsync({ productId, quantity: 1 })
      setMsg('Added')
      await refreshCart()
    } catch (err: any) {
      setMsg(err?.response?.data?.message || 'Failed to add')
    } finally {
      setTimeout(() => setMsg(null), 1500)
    }
  }

  return (
    <button
      type="button"
      onClick={add}
      disabled={addToCartMutation.isPending}
      style={{
        border: 'none',
        cursor: addToCartMutation.isPending ? 'not-allowed' : 'pointer',
        padding: '10px 16px',
        borderRadius: 999,
        background: 'linear-gradient(145deg, var(--brand), var(--brand2))',
        color: '#111',
        fontWeight: 900,
        opacity: addToCartMutation.isPending ? 0.7 : 1,
        minWidth: 96,
      }}
    >
      {addToCartMutation.isPending ? 'Adding…' : msg ? msg : 'Add'}
    </button>
  )
}

