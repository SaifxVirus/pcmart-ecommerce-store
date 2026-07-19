// Simple: Admin products management screen
import React, { useMemo, useState } from 'react'
import NavBar from '../components/NavBar'
import { resolveImageUrl } from '../utils/image'
import { useAuth } from '../components/AuthContext'
import { useCreateProductMutation, useDeleteProductMutation, useProductsQuery, useUpdateProductMutation } from '../api/hooks'
import { PRODUCT_CATEGORIES, DEFAULT_PRODUCT_CATEGORY } from '../constants/categories'

type Product = {
  _id: string
  name: string
  description?: string
  price: number
  category?: string
  stock?: number
  imageUrl?: string
}

type FormState = {
  name: string
  description: string
  price: string
  category: string
  stock: string
  imageFiles: File[]
  imagePreview: string
}

const emptyForm = (): FormState => ({
  name: '',
  description: '',
  price: '',
  category: '',
  stock: '',
  imageFiles: [],
  imagePreview: '',
})

export default function AdminProducts() {
  const { user, loading: authLoading } = useAuth()

  const [products, setProducts] = useState<Product[]>([])
  const [error, setError] = useState<string | null>(null)

  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const [mode, setMode] = useState<'create' | 'edit'>('create')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm())

  const isAdmin = user?.role === 'admin'
  const createProductMutation = useCreateProductMutation()
  const updateProductMutation = useUpdateProductMutation()
  const deleteProductMutation = useDeleteProductMutation()
  const busy = createProductMutation.isPending || updateProductMutation.isPending || deleteProductMutation.isPending
  const { data: productsData, isLoading, error: productsError } = useProductsQuery({ q, page, limit: 12 })

  const categoryOptions = React.useMemo(() => {
    const set = new Set(PRODUCT_CATEGORIES)
    if (form.category && !set.has(form.category)) {
      set.add(form.category)
    }
    return Array.from(set)
  }, [form.category])

  React.useEffect(() => {
    if (!productsData) return
    setProducts((productsData.items || []) as Product[])
    setTotalPages(productsData.totalPages || 1)
  }, [productsData])

  React.useEffect(() => {
    if (productsError) {
      setError(productsError.message || 'Failed to load admin products')
    }
  }, [productsError])

  async function load() {
    setError(null)
  }

  function startCreate() {
    setMode('create')
    setEditingId(null)
    setForm(emptyForm())
  }

  function startEdit(p: Product) {
    setMode('edit')
    setEditingId(p._id)
    setForm({
      name: p.name || '',
      description: p.description || '',
      price: String(p.price ?? ''),
      category: p.category || '',
      stock: String(p.stock ?? ''),
      imageFiles: [],
      imagePreview: p.imageUrl || '',
    })
  }

  const canSubmit = useMemo(() => {
    if (busy) return false
    if (!form.name.trim()) return false
    if (!form.price.trim()) return false
    if (!form.stock.trim()) return false
    if (!form.category.trim()) return false
    const priceNum = Number(form.price)
    const stockNum = Number(form.stock)
    if (Number.isNaN(priceNum) || Number.isNaN(stockNum)) return false
    if (priceNum < 0 || stockNum < 0) return false
    if (mode === 'create' && form.imageFiles.length === 0) return false
    return true
  }, [form, busy, mode])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!isAdmin) return

    setError(null)
    try {
      const fd = new FormData()
      fd.append('name', form.name.trim())
      fd.append('description', form.description || '')
      fd.append('price', form.price)
      fd.append('category', form.category || DEFAULT_PRODUCT_CATEGORY)
      fd.append('stock', form.stock)
      form.imageFiles.forEach((file) => fd.append('images', file))

      if (mode === 'create') {
        await createProductMutation.mutateAsync(fd)
        startCreate()
      } else {
        if (!editingId) throw new Error('Missing product id')
        await updateProductMutation.mutateAsync({ productId: editingId, payload: fd })
        startCreate()
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to save product')
    }
  }

  async function removeProduct(productId: string) {
    if (!isAdmin) return
    if (!confirm('Delete this product?')) return

    setError(null)
    try {
      await deleteProductMutation.mutateAsync(productId)
      if (editingId === productId) startCreate()
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to delete product')
    }
  }

  return (
    <div>
      <NavBar />

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 18px' }}>
        <h2 style={{ margin: 0, fontSize: 26, letterSpacing: '-.01em' }}>Admin - Products</h2>

        {!isAdmin && !authLoading ? (
          <div style={{ marginTop: 14, color: 'rgba(255,255,255,.66)' }}>
            Admin access required.
          </div>
        ) : (
          <>
            {error ? <div style={{ color: '#ffb4b4', marginTop: 12 }}>{error}</div> : null}

            <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: '1.05fr .95fr', gap: 16 }}>
              <div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search products"
                    style={{
                      padding: '10px 12px',
                      borderRadius: 12,
                      border: '1px solid rgba(255,255,255,.14)',
                      background: 'rgba(0,0,0,.25)',
                      color: 'white',
                      minWidth: 220,
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setPage(1)
                      load()
                    }}
                    style={{
                      border: '1px solid rgba(255,255,255,.14)',
                      background: 'rgba(255,255,255,.04)',
                      color: 'white',
                      padding: '10px 14px',
                      borderRadius: 999,
                      cursor: 'pointer',
                      fontWeight: 900,
                    }}
                  >
                    Refresh
                  </button>
                </div>

                <div style={{ marginTop: 12 }}>
                  {isLoading ? (
                    <div style={{ color: 'rgba(255,255,255,.66)' }}>Loading…</div>
                  ) : (
                    <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', display: 'grid', gap: 14 }}>
                      {products.map((p) => (
                        <div key={p._id} className="surface surface-sm" style={{ padding: 14 }}>
                          <div style={{ display: 'flex', gap: 12 }}>
                            <div style={{ width: 90, height: 70, borderRadius: 14, border: '1px solid rgba(255,255,255,.10)', overflow: 'hidden' }}>
                              {p.imageUrl ? (
                                  <img src={resolveImageUrl(p.imageUrl)} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,.5)', fontWeight: 800 }}>
                                  No image
                                </div>
                              )}
                            </div>

                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 950 }}>{p.name}</div>
                              <div style={{ marginTop: 6, color: 'rgba(255,255,255,.66)', fontSize: 13 }}>
                                ${Number(p.price ?? 0).toFixed(2)} • Stock: {p.stock ?? 0}
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: 10, marginTop: 12, justifyContent: 'space-between' }}>
                            <button
                              type="button"
                              onClick={() => startEdit(p)}
                              style={{
                                border: '1px solid rgba(255,255,255,.14)',
                                background: 'rgba(255,255,255,.04)',
                                color: 'white',
                                padding: '8px 10px',
                                borderRadius: 12,
                                cursor: 'pointer',
                                fontWeight: 900,
                              }}
                              disabled={busy}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => removeProduct(p._id)}
                              style={{
                                border: '1px solid rgba(255,180,180,.28)',
                                background: 'rgba(255,180,180,.08)',
                                color: '#ffb4b4',
                                padding: '8px 10px',
                                borderRadius: 12,
                                cursor: 'pointer',
                                fontWeight: 900,
                              }}
                              disabled={busy}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}

                      {products.length === 0 ? (
                        <div style={{ color: 'rgba(255,255,255,.66)' }}>No products found.</div>
                      ) : null}
                    </div>
                  )}
                </div>

                <div style={{ marginTop: 18, display: 'flex', justifyContent: 'center', gap: 12, alignItems: 'center' }}>
                  <button
                    disabled={page <= 1 || isLoading}
                    onClick={() => setPage((x) => Math.max(1, x - 1))}
                    style={pagerBtnStyle(page <= 1 || isLoading)}
                  >
                    Prev
                  </button>
                  <div style={{ color: 'rgba(255,255,255,.66)', fontSize: 13 }}>
                    Page {page} / {totalPages}
                  </div>
                  <button
                    disabled={page >= totalPages || isLoading}
                    onClick={() => setPage((x) => x + 1)}
                    style={pagerBtnStyle(page >= totalPages || isLoading)}
                  >
                    Next
                  </button>
                </div>
              </div>

              <div>
                <div className="surface" style={{ padding: 14, boxShadow: 'var(--surface-shadow)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div style={{ fontWeight: 950, fontSize: 16 }}>
                      {mode === 'create' ? 'Create product' : 'Edit product'}
                    </div>
                    {mode === 'edit' ? (
                      <button
                        type="button"
                        onClick={startCreate}
                        disabled={busy}
                        style={{
                          border: '1px solid rgba(255,255,255,.14)',
                          background: 'rgba(255,255,255,.04)',
                          color: 'white',
                          padding: '8px 10px',
                          borderRadius: 12,
                          cursor: 'pointer',
                          fontWeight: 900,
                        }}
                      >
                        Cancel
                      </button>
                    ) : null}
                  </div>

                  <form onSubmit={onSubmit} style={{ marginTop: 12, display: 'grid', gap: 12 }}>
                    <label style={{ display: 'grid', gap: 6 }}>
                      <span style={{ color: 'rgba(255,255,255,.7)', fontSize: 13 }}>Name</span>
                      <input
                        value={form.name}
                        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                        type="text"
                        style={inputStyle}
                      />
                    </label>

                    <label style={{ display: 'grid', gap: 6 }}>
                      <span style={{ color: 'rgba(255,255,255,.7)', fontSize: 13 }}>Description</span>
                      <textarea
                        value={form.description}
                        onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                        style={{ ...inputStyle, minHeight: 84, resize: 'vertical', padding: '10px 12px' }}
                      />
                    </label>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <label style={{ display: 'grid', gap: 6 }}>
                        <span style={{ color: 'rgba(255,255,255,.7)', fontSize: 13 }}>Price</span>
                        <input
                          value={form.price}
                          onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                          type="number"
                          step="0.01"
                          style={inputStyle}
                        />
                      </label>
                      <label style={{ display: 'grid', gap: 6 }}>
                        <span style={{ color: 'rgba(255,255,255,.7)', fontSize: 13 }}>Stock</span>
                        <input
                          value={form.stock}
                          onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                          type="number"
                          step="1"
                          style={inputStyle}
                        />
                      </label>
                    </div>

                    <label style={{ display: 'grid', gap: 6 }}>
                      <span style={{ color: 'rgba(255,255,255,.7)', fontSize: 13 }}>Category</span>
                      <select
                        value={form.category}
                        onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                        style={inputStyle}
                        disabled={busy}
                      >
                        <option value="">Select a category</option>
                        {categoryOptions.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label style={{ display: 'grid', gap: 6 }}>
                      <span style={{ color: 'rgba(255,255,255,.7)', fontSize: 13 }}>
                        Image {mode === 'create' ? '(required)' : '(optional for edits)'}
                      </span>
                      <input
                        name="images"
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => {
                          const files = Array.from(e.target.files || [])
                          setForm((f) => ({
                            ...f,
                            imageFiles: files,
                            imagePreview: files[0] ? URL.createObjectURL(files[0]) : f.imagePreview,
                          }))
                        }}
                        style={{ color: 'white' }}
                        disabled={busy}
                      />
                    </label>

                    {form.imagePreview ? (
                      <div style={{ width: '100%', marginTop: -4 }}>
                        <div style={{ color: 'rgba(255,255,255,.66)', fontSize: 12, marginBottom: 8 }}>Preview</div>
                        <img
                          src={form.imagePreview}
                          alt="preview"
                          style={{ width: '100%', maxHeight: 170, objectFit: 'cover', borderRadius: 14, border: '1px solid rgba(255,255,255,.10)' }}
                        />
                      </div>
                    ) : null}

                    <button
                      type="submit"
                      disabled={!canSubmit}
                      style={{
                        border: 'none',
                        padding: '12px 16px',
                        borderRadius: 999,
                        background: 'linear-gradient(145deg, var(--brand), var(--brand2))',
                        color: '#111',
                        fontWeight: 900,
                        cursor: !canSubmit ? 'not-allowed' : 'pointer',
                        opacity: !canSubmit ? 0.7 : 1,
                      }}
                    >
                      {busy ? 'Saving…' : mode === 'create' ? 'Create' : 'Save changes'}
                    </button>

                    <div style={{ color: 'rgba(255,255,255,.60)', fontSize: 12, lineHeight: 1.5 }}>
                      {mode === 'create'
                        ? 'At least one product image is required when creating a new product.'
                        : 'If you do not choose new images while editing, the existing images stay unchanged.'}
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  padding: '10px 12px',
  borderRadius: 12,
  border: '1px solid rgba(255,255,255,.14)',
  outline: 'none',
  background: 'rgba(0,0,0,.25)',
  color: 'white',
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

