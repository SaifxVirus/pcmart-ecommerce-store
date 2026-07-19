// Simple: Application routes setup
import React from 'react'
import { Routes, Route } from 'react-router-dom'
import Home from '../screens/Home'
import Login from '../screens/Login'
import Products from '../screens/Products'
import ProductDetails from '../screens/ProductDetails'
import Cart from '../screens/Cart'
import Shipping from '../screens/Shipping'
import Orders from '../screens/Orders'
import Profile from '../screens/Profile'
import AdminProducts from '../screens/AdminProducts'
import AdminAccounts from '../screens/AdminAccounts'
import { ProtectedRoute, AdminRoute } from '../components/ProtectedRoute'

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/products" element={<Products />} />
      <Route path="/products/:id" element={<ProductDetails />} />
      <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
      <Route path="/shipping" element={<ProtectedRoute><Shipping /></ProtectedRoute>} />
      <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/admin/products" element={<AdminRoute><AdminProducts /></AdminRoute>} />
      <Route path="/admin/panel" element={<AdminRoute><AdminAccounts /></AdminRoute>} />
    </Routes>
  )
}





