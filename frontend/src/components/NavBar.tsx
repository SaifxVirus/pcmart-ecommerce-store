// Simple: Navigation bar and topbar UI
import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { useCart } from './CartContext'

export default function NavBar() {
  const location = useLocation()
  const { user, loading, logout, refreshMe } = useAuth()
  const { cartCount } = useCart()


  const linkStyle = (to: string): React.CSSProperties => {
    const active = location.pathname === to
    return active
      ? {
          color: 'rgba(255,255,255,.95)',
          borderColor: 'rgba(255,255,255,.16)',
          background: 'rgba(255,255,255,.05)',
        }
      : {
          color: 'rgba(255,255,255,.66)',
        }
  }

  return (
    <header className="topbar">
      <div className="topbarInner">
        <div className="brand">
          <div className="logoMark" />
          <div className="brandText">
            <b>PCMART</b>
            <span>New collection • 2026</span>
          </div>
        </div>

        <nav className="nav">
          <Link to="/" style={{ textDecoration: 'none', ...linkStyle('/') }}>
            Home
          </Link>
          <Link to="/products" style={{ textDecoration: 'none', ...linkStyle('/products') }}>
            Products
          </Link>
          <Link to="/cart" style={{ textDecoration: 'none', ...linkStyle('/cart') }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <span>Cart</span>
              <span
                style={{
                  minWidth: 24,
                  height: 24,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 999,
                  border: '1px solid rgba(255,255,255,.14)',
                  background: 'rgba(255,255,255,.06)',
                  color: 'rgba(255,255,255,.95)',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {cartCount}
              </span>
            </span>
          </Link>

          {!loading && user ? (
            <Link to="/orders" style={{ textDecoration: 'none', ...linkStyle('/orders') }}>
              Orders
            </Link>
          ) : null}

          {!loading && user?.role === 'admin' ? (
            <>
              <Link to="/admin/products" style={{ textDecoration: 'none', ...linkStyle('/admin/products') }}>
                Admin Products
              </Link>
              <Link to="/admin/panel" style={{ textDecoration: 'none', marginLeft: 12, ...linkStyle('/admin/panel') }}>
                Admin panel
              </Link>
            </>
          ) : null}
        </nav>


        <div className="cta">
          <span className="pill">
            <span className="pillDot" />
            Free shipping over $50
          </span>
          <div className="primaryBtn" style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            {!loading && user ? (

              <Link to="/profile" style={{ textDecoration: 'none' }}>
                <span style={{ color: 'white', fontWeight: 900, cursor: 'pointer' }}>Profile</span>
              </Link>
            ) : (

              <Link to="/login" style={{ textDecoration: 'none' }}>
                <span style={{ color: 'white', fontWeight: 900, cursor: 'pointer' }}>Sign in</span>
              </Link>
            )}
          </div>


        </div>
      </div>
    </header>
  )
}

