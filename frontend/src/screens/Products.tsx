// Simple: Products listing screen
import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import NavBar from '../components/NavBar'
import { resolveImageUrl } from '../utils/image'
import { useCart } from '../components/CartContext'
import { useAddToCartMutation, useProductCategoriesQuery, useProductsQuery } from '../api/hooks'
import { PRODUCT_CATEGORIES } from '../constants/categories'

type Product = {
  _id: string
  name: string
  description?: string
  price: number
  category?: string
  stock?: number
  imageUrl?: string
}

export default function Products() {
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)
  const { cartCount } = useCart()

  const categoriesQuery = useProductCategoriesQuery()
  const categoryOptions = React.useMemo(() => {
    const backendCategories = categoriesQuery.data && categoriesQuery.data.length > 0 ? categoriesQuery.data : PRODUCT_CATEGORIES
    if (category && !backendCategories.includes(category)) {
      return [...backendCategories, category]
    }
    return backendCategories
  }, [categoriesQuery.data, category])
  const productsQuery = useProductsQuery({ q, category, sortBy, page, limit: 12 })

  const products = productsQuery.data?.items ?? []
  const totalPages = productsQuery.data?.totalPages ?? 1
  const canPrev = page > 1
  const canNext = page < totalPages

  const actions = useMemo(() => {
    return (
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setPage(1)
            }}
            placeholder="Search"
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,.14)',
              background: 'rgba(0,0,0,.25)',
              color: 'white',
              minWidth: 220,
            }}
          />

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value)
              setPage(1)
            }}
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,.14)',
              background: 'rgba(0,0,0,.25)',
              color: 'white',
            }}
          >
            <option value="">All categories</option>
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,.14)',
              background: 'rgba(0,0,0,.25)',
              color: 'white',
            }}
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low → High</option>
            <option value="price_desc">Price: High → Low</option>
          </select>
        </div>

        <Link to="/cart" style={{ color: 'inherit', textDecoration: 'none' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <span>Cart</span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: 26,
                padding: '0 10px',
                height: 26,
                borderRadius: 999,
                border: '1px solid rgba(255,255,255,.14)',
                background: 'rgba(255,255,255,.04)',
                color: 'rgba(255,255,255,.9)',
                fontWeight: 800,
                fontSize: 13,
              }}
            >
              {cartCount}
            </span>
          </div>
        </Link>
      </div>
    )
  }, [cartCount, category, q, sortBy])

  return (
    <div>
      <NavBar />
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 18px' }}>
        <h2 style={{ margin: 0, fontSize: 26, letterSpacing: '-.01em' }}>Products</h2>

        <p style={{ marginTop: 8, color: 'rgba(255,255,255,.66)', lineHeight: 1.6 }}>
          Browse catalog with search, sorting, and pagination.
        </p>

        <div style={{ marginTop: 14 }}>{actions}</div>

        {productsQuery.error ? <div style={{ color: '#ffb4b4', marginTop: 12 }}>{(productsQuery.error as any)?.message || 'Failed to load products'}</div> : null}

        <div style={{ marginTop: 16 }}>
          {productsQuery.isLoading ? (
            <div style={{ color: 'rgba(255,255,255,.66)' }}>Loading…</div>
          ) : (
            <div
              className="grid"
              style={{
                gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                marginTop: 0,
                gap: 14,
              }}
            >
              {products.map((p) => (
                <div key={p._id} className="card" style={{ minHeight: 250 }}>
                  {p.imageUrl ? (
                    <img
                      src={resolveImageUrl(p.imageUrl)}
                      alt={p.name}
                      style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 14, border: '1px solid rgba(255,255,255,.10)' }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: 140,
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

                  <h3 style={{ marginTop: 12 }}>
                    <Link to={`/products/${p._id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                      {p.name}
                    </Link>
                  </h3>
                  <p style={{ marginTop: 8 }}>{p.description ? p.description.slice(0, 90) : ''}</p>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, gap: 10 }}>
                    <div style={{ fontWeight: 900 }}>${Number(p.price).toFixed(2)}</div>
                    <AddToCartButton productId={p._id} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ marginTop: 18, display: 'flex', justifyContent: 'center', gap: 12 }}>
          <button
            disabled={!canPrev || productsQuery.isLoading}
            onClick={() => setPage((x) => Math.max(1, x - 1))}
            style={pagerBtnStyle(!canPrev || productsQuery.isLoading)}
          >
            Prev
          </button>
          <div style={{ alignSelf: 'center', color: 'rgba(255,255,255,.66)', fontSize: 13 }}>
            Page {page} / {totalPages}
          </div>
          <button
            disabled={!canNext || productsQuery.isLoading}
            onClick={() => setPage((x) => x + 1)}
            style={pagerBtnStyle(!canNext || productsQuery.isLoading)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  )
}

function pagerBtnStyle(disabled: boolean) {
  return {
    border: '1px solid rgba(255,255,255,.14)',
    background: 'rgba(255,255,255,.04)',
    color: 'white',
    padding: '10px 14px',
    borderRadius: 999,
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.55 : 1,
  } as React.CSSProperties
}

function AddToCartButton({ productId }: { productId: string }) {
  const [msg, setMsg] = useState<string | null>(null)
  const addToCartMutation = useAddToCartMutation()
  const { refreshCart } = useCart()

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
        padding: '9px 12px',
        borderRadius: 999,
        background: 'linear-gradient(145deg, var(--brand), var(--brand2))',
        color: '#111',
        fontWeight: 900,
        opacity: addToCartMutation.isPending ? 0.7 : 1,
        minWidth: 108,
      }}
    >
      {addToCartMutation.isPending ? 'Adding…' : msg ? msg : 'Add'}
    </button>
  )
}


