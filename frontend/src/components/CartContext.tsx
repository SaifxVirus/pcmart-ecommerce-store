// Cart context providing cart count and refresh functionality
import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from './AuthContext'
import { useCartQuery } from '../api/hooks'

type CartContextValue = {
  cartCount: number
  loading: boolean
  refreshCart: () => Promise<void>
}

const CartContext = createContext<CartContextValue | undefined>(undefined)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const cartQuery = useCartQuery(Boolean(user?.id))

  const cartCount = useMemo(() => {
    const items = cartQuery.data?.items ?? []
    return items.reduce((sum: number, item: any) => sum + (item?.quantity || 0), 0)
  }, [cartQuery.data])

  const loading = cartQuery.isLoading || cartQuery.isFetching

  const refreshCart = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['cart'] })
    await queryClient.refetchQueries({ queryKey: ['cart'], type: 'active' })
  }, [queryClient])

  useEffect(() => {
    if (user?.id) {
      void refreshCart()
    }
  }, [refreshCart, user?.id])

  const value = useMemo(
    () => ({ cartCount, loading, refreshCart }),
    [cartCount, loading, refreshCart],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
