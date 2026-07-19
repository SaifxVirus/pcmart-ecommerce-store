import React, { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import NavBar from '../components/NavBar'
import { resolveImageUrl } from '../utils/image'
import { useCart } from '../components/CartContext'
import { useAuth } from '../components/AuthContext'
import { useAddToCartMutation, useCreateReviewMutation, useProductQuery, useReviewsQuery } from '../api/hooks'

type Product = {
  _id: string
  name: string
  description?: string
  category?: string
  price: number
  stock?: number
  imageUrl?: string
}

type Review = {
  _id: string
  rating: number
  comment?: string
  userId: string
  createdAt?: string
}

export default function ProductDetails() {
  const { id } = useParams<{ id: string }>()
  const [qty, setQty] = useState(1)
  const [cartMessage, setCartMessage] = useState<string | null>(null)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [reviewMessage, setReviewMessage] = useState<string | null>(null)
  const { refreshCart } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data: product, isLoading, error } = useProductQuery(id)
  const reviewsQuery = useReviewsQuery(id)
  const addToCartMutation = useAddToCartMutation()
  const createReviewMutation = useCreateReviewMutation(id)

  const canAdd = useMemo(() => !!product && qty >= 1 && qty <= (product.stock ?? 9999), [product, qty])

  async function handleAdd() {
    if (!product || !canAdd) return
    setCartMessage(null)
    try {
      await addToCartMutation.mutateAsync({ productId: product._id, quantity: qty })
      setCartMessage('Added to cart')
      await refreshCart()
    } catch (err: any) {
      setCartMessage(err?.response?.data?.message || 'Failed to add to cart')
    } finally {
      setTimeout(() => setCartMessage(null), 2000)
    }
  }

  async function handleReviewSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setReviewMessage(null)
    if (!id) return

    try {
      await createReviewMutation.mutateAsync({ rating, comment })
      setReviewMessage('Review submitted successfully')
      setComment('')
      setRating(5)
    } catch (err: any) {
      setReviewMessage(err?.response?.data?.message || 'Failed to submit review')
    }
  }

  return (
    <div>
      <NavBar />
      <div style={{ maxWidth: 1000, margin: '40px auto', padding: '0 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 26, letterSpacing: '-.01em' }}>Product details</h2>
            <p style={{ marginTop: 6, color: 'rgba(255,255,255,.66)' }}>
              Browse the product description, category, purchase options, and reviews.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/products')}
            style={{
              border: '1px solid rgba(255,255,255,.14)',
              background: 'rgba(255,255,255,.04)',
              color: 'white',
              borderRadius: 999,
              padding: '10px 16px',
              cursor: 'pointer',
              fontWeight: 900,
            }}
          >
            Back to products
          </button>
        </div>

        {isLoading ? (
          <div style={{ marginTop: 24, color: 'rgba(255,255,255,.66)' }}>Loading product…</div>
        ) : error ? (
          <div style={{ marginTop: 24, color: '#ffb4b4' }}>{error.message || 'Failed to load product'}</div>
        ) : !product ? (
          <div style={{ marginTop: 24, color: 'rgba(255,255,255,.66)' }}>Product not found.</div>
        ) : (
          <div style={{ marginTop: 24, display: 'grid', gridTemplateColumns: '1.25fr .75fr', gap: 24 }}>
            <div style={{ borderRadius: 18, border: '1px solid rgba(255,255,255,.10)', background: 'rgba(255,255,255,.03)', padding: 20 }}>
              {product.imageUrl ? (
                <img
                  src={resolveImageUrl(product.imageUrl)}
                  alt={product.name}
                  style={{ width: '100%', height: 360, objectFit: 'cover', borderRadius: 18, border: '1px solid rgba(255,255,255,.10)' }}
                />
              ) : (
                <div
                  style={{
                    width: '100%',
                    height: 360,
                    borderRadius: 18,
                    border: '1px dashed rgba(255,255,255,.16)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'rgba(255,255,255,.5)',
                    fontWeight: 900,
                  }}
                >
                  No image available
                </div>
              )}

              <div style={{ marginTop: 24 }}>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ color: 'rgba(255,255,255,.6)', fontSize: 13 }}>Category</span>
                  <span style={{ padding: '6px 10px', borderRadius: 999, background: 'rgba(255,255,255,.05)', color: 'white', fontWeight: 700, fontSize: 13 }}>
                    {product.category || 'general'}
                  </span>
                </div>

                <h3 style={{ marginTop: 16, fontSize: 28 }}>{product.name}</h3>
                <div style={{ marginTop: 10, fontSize: 24, fontWeight: 900 }}>${Number(product.price).toFixed(2)}</div>
                <p style={{ marginTop: 20, color: 'rgba(255,255,255,.75)', lineHeight: 1.8 }}>{product.description || 'No description available for this product.'}</p>
              </div>

              <section style={{ marginTop: 32 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                  <div>
                    <div style={{ color: 'rgba(255,255,255,.66)', fontSize: 13 }}>Reviews</div>
                    <div style={{ marginTop: 6, fontWeight: 900 }}>{reviewsQuery.data?.length ?? 0} review(s)</div>
                  </div>
                  {reviewsQuery.isLoading ? (
                    <div style={{ color: 'rgba(255,255,255,.66)' }}>Loading reviews…</div>
                  ) : null}
                </div>

                <div style={{ marginTop: 16, display: 'grid', gap: 12 }}>
                  {reviewsQuery.data && reviewsQuery.data.length > 0 ? (
                    reviewsQuery.data.map((review: Review) => (
                      <div key={review._id} style={{ padding: 16, borderRadius: 16, background: 'rgba(0,0,0,.16)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                          <div style={{ fontWeight: 700 }}>Rating: {review.rating}/5</div>
                          <div style={{ color: 'rgba(255,255,255,.66)', fontSize: 13 }}>{review.createdAt ? new Date(review.createdAt).toLocaleDateString() : 'Just now'}</div>
                        </div>
                        {review.comment ? <p style={{ marginTop: 10, color: 'rgba(255,255,255,.75)' }}>{review.comment}</p> : <p style={{ marginTop: 10, color: 'rgba(255,255,255,.58)' }}>No comment provided.</p>}
                      </div>
                    ))
                  ) : (
                    <div style={{ color: 'rgba(255,255,255,.66)' }}>No reviews yet for this product.</div>
                  )}
                </div>
              </section>

              <section style={{ marginTop: 24, padding: 18, borderRadius: 16, background: 'rgba(255,255,255,.02)' }}>
                <div style={{ fontWeight: 900, marginBottom: 12 }}>Write a review</div>
                {user ? (
                  <form onSubmit={handleReviewSubmit} style={{ display: 'grid', gap: 14 }}>
                    <label style={{ display: 'grid', gap: 8 }}>
                      Rating
                      <select
                        value={rating}
                        onChange={(event) => setRating(Number(event.target.value))}
                        style={{ padding: 12, borderRadius: 12, border: '1px solid rgba(255,255,255,.14)', background: 'rgba(0,0,0,.25)', color: 'white' }}
                      >
                        {[5, 4, 3, 2, 1].map((value) => (
                          <option key={value} value={value}>{value}</option>
                        ))}
                      </select>
                    </label>
                    <label style={{ display: 'grid', gap: 8 }}>
                      Comment
                      <textarea
                        value={comment}
                        onChange={(event) => setComment(event.target.value)}
                        rows={4}
                        style={{ padding: 12, borderRadius: 12, border: '1px solid rgba(255,255,255,.14)', background: 'rgba(0,0,0,.25)', color: 'white', resize: 'vertical' }}
                      />
                    </label>
                    {reviewMessage ? <div style={{ color: '#fff', opacity: 0.9 }}>{reviewMessage}</div> : null}
                    <button
                      type="submit"
                      disabled={createReviewMutation.isPending}
                      style={{ border: 'none', cursor: createReviewMutation.isPending ? 'not-allowed' : 'pointer', padding: '14px 18px', borderRadius: 999, background: 'linear-gradient(145deg, var(--brand), var(--brand2))', color: '#111', fontWeight: 900, opacity: createReviewMutation.isPending ? 0.7 : 1 }}
                    >
                      {createReviewMutation.isPending ? 'Submitting…' : 'Submit review'}
                    </button>
                  </form>
                ) : (
                  <div style={{ color: 'rgba(255,255,255,.75)' }}>
                    Please <Link to="/login">log in</Link> to submit a review.
                  </div>
                )}
              </section>
            </div>

            <div style={{ borderRadius: 18, border: '1px solid rgba(255,255,255,.10)', background: 'rgba(255,255,255,.03)', padding: 20, display: 'grid', gap: 16 }}>
              <div>
                <div style={{ color: 'rgba(255,255,255,.66)', fontSize: 13 }}>Stock</div>
                <div style={{ marginTop: 8, fontWeight: 900 }}>{product.stock ?? 0} available</div>
              </div>

              <div>
                <label style={{ display: 'grid', gap: 8, marginBottom: 8, color: 'rgba(255,255,255,.7)', fontSize: 13 }}>
                  Quantity
                </label>
                <input
                  type="number"
                  min={1}
                  max={product.stock ?? 9999}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                  style={{ width: '100%', padding: '12px', borderRadius: 12, border: '1px solid rgba(255,255,255,.14)', background: 'rgba(0,0,0,.25)', color: 'white' }}
                />
              </div>

              {cartMessage ? <div style={{ color: '#fff', opacity: 0.9 }}>{cartMessage}</div> : null}

              <button
                type="button"
                onClick={handleAdd}
                disabled={!canAdd || addToCartMutation.isPending}
                style={{ border: 'none', cursor: !canAdd || addToCartMutation.isPending ? 'not-allowed' : 'pointer', padding: '14px 18px', borderRadius: 999, background: 'linear-gradient(145deg, var(--brand), var(--brand2))', color: '#111', fontWeight: 900, opacity: !canAdd || addToCartMutation.isPending ? 0.7 : 1 }}
              >
                {addToCartMutation.isPending ? 'Adding…' : 'Add to cart'}
              </button>

              <Link to="/cart" style={{ display: 'inline-flex', justifyContent: 'center', padding: '14px 18px', borderRadius: 999, border: '1px solid rgba(255,255,255,.14)', color: 'white', textDecoration: 'none' }}>
                Go to cart
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
