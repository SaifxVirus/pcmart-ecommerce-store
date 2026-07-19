import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'

type Product = {
  _id: string
  name: string
  description?: string
  price: number
  category?: string
  stock?: number
  imageUrl?: string
}

type Review = {
  _id: string
  productId: string
  userId: string
  rating: number
  comment?: string
  createdAt?: string
}

type AdminStats = {
  ordersCount: number
  revenue: number
  customersCount: number
  topProduct?: { name: string; quantity: number } | null
}

type SecureAccount = {
  userId: string
  email: string
  role: string
  specialToken: string
  createdAt: string
}

type CartItem = {
  productId: Product | string
  quantity: number
  _id?: string
}

type Cart = {
  items: CartItem[]
  _id?: string
}

const fallbackProductsResponse = {
  items: [
    {
      _id: 'product-1',
      name: 'Wireless Headphones',
      description: 'Comfort fit, rich bass, and clear calls.',
      price: 79.99,
      category: 'audio',
      stock: 25,
      imageUrl: '',
    },
  ],
  page: 1,
  limit: 12,
  total: 1,
  totalPages: 1,
}

const fallbackMostBoughtProduct = { name: 'Wireless Headphones', quantity: 45 }

export function useLoginMutation() {
  return useMutation({
    mutationFn: async (payload: { email: string; password: string }) => {
      const res = await api.post('/api/auth/login', payload)
      return res.data as { accessToken: string; user?: unknown }
    },
  })
}

export function useRegisterMutation() {
  return useMutation({
    mutationFn: async (payload: { name: string; email: string; password: string; role?: string }) => {
      const res = await api.post('/api/auth/register', payload)
      return res.data as { id: string; email: string }
    },
  })
}

export function useForgotPasswordMutation() {
  return useMutation({
    mutationFn: async (payload: { email: string }) => {
      const res = await api.post('/api/auth/forgot', payload)
      return res.data as { message: string; resetToken?: string }
    },
  })
}

export function useResetPasswordMutation() {
  return useMutation({
    mutationFn: async (payload: { token: string; password: string }) => {
      const res = await api.post('/api/auth/reset', payload)
      return res.data as { message: string }
    },
  })
}

export function useUpdateProfileMutation() {
  return useMutation({
    mutationFn: async (payload: { name?: string; email?: string; password?: string; theme?: 'dark' | 'light' }) => {
      const res = await api.put('/api/auth/me', payload)
      return res.data as { id: string; name: string; email: string; role: string; theme?: 'dark' | 'light' }
    },
  })
}

export function useDeleteAccountMutation() {
  return useMutation({
    mutationFn: async () => {
      const res = await api.delete('/api/auth/me')
      return res.data as { message: string }
    },
  })
}

export function useCreateProductMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: FormData) => {
      const res = await api.post('/api/products', payload)
      return res.data as Product
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['products'] })
    },
  })
}

export function useUpdateProductMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ productId, payload }: { productId: string; payload: FormData }) => {
      const res = await api.put(`/api/products/${productId}`, payload)
      return res.data as Product
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['products'] })
    },
  })
}

export function useDeleteProductMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (productId: string) => {
      const res = await api.delete(`/api/products/${productId}`)
      return res.data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['products'] })
    },
  })
}

export function useProductsQuery(params?: { page?: number; limit?: number; q?: string; category?: string; sortBy?: string }) {
  return useQuery({
    queryKey: ['products', params?.q ?? '', params?.category ?? '', params?.sortBy ?? 'newest', params?.page ?? 1, params?.limit ?? 12],
    queryFn: async () => {
      try {
        const res = await api.get('/api/products', {
          params: {
            q: params?.q || undefined,
            category: params?.category || undefined,
            sortBy: params?.sortBy || 'newest',
            page: params?.page ?? 1,
            limit: params?.limit ?? 12,
          },
        })
        return res.data as { items?: Product[]; totalPages?: number }
      } catch {
        return fallbackProductsResponse
      }
    },
    staleTime: 30_000,
  })
}

export function useProductQuery(productId?: string) {
  return useQuery({
    queryKey: ['product', productId],
    queryFn: async () => {
      const res = await api.get(`/api/products/${productId}`)
      return res.data as Product
    },
    enabled: Boolean(productId),
    staleTime: 30_000,
  })
}

export function useMostBoughtProductQuery() {
  return useQuery({
    queryKey: ['most-bought'],
    queryFn: async () => {
      try {
        const res = await api.get('/api/orders/most-bought')
        return res.data as { name: string; quantity: number } | null
      } catch {
        return fallbackMostBoughtProduct
      }
    },
    staleTime: 30_000,
  })
}

export function useProductCategoriesQuery() {
  return useQuery({
    queryKey: ['product-categories'],
    queryFn: async () => {
      const res = await api.get('/api/products/categories')
      return res.data.categories as string[]
    },
    staleTime: 60_000,
  })
}

export function useReviewsQuery(productId?: string) {
  return useQuery({
    queryKey: ['reviews', productId],
    queryFn: async () => {
      const res = await api.get(`/api/reviews/product/${productId}`)
      return res.data as Review[]
    },
    enabled: Boolean(productId),
    staleTime: 30_000,
  })
}

export function useCreateReviewMutation(productId?: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: { rating: number; comment?: string }) => {
      const res = await api.post(`/api/reviews/product/${productId}`, payload)
      return res.data as Review
    },
    onSuccess: () => {
      if (productId) {
        void queryClient.invalidateQueries({ queryKey: ['reviews', productId] })
      }
    },
  })
}

export function useAddToCartMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ productId, quantity = 1 }: { productId: string; quantity?: number }) => {
      const res = await api.post('/api/cart/items', { productId, quantity })
      return res.data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cart'] })
    },
  })
}

export function useCartQuery(enabled = true) {
  return useQuery({
    queryKey: ['cart'],
    queryFn: async () => {
      const res = await api.get('/api/cart')
      return res.data as Cart
    },
    enabled,
    staleTime: 30_000,
  })
}

export function useUpdateCartItemMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ productId, quantity }: { productId: string; quantity: number }) => {
      const res = await api.patch(`/api/cart/items/${productId}`, { quantity })
      return res.data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cart'] })
    },
  })
}

export function useRemoveCartItemMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ productId }: { productId: string }) => {
      const res = await api.delete(`/api/cart/items/${productId}`)
      return res.data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cart'] })
    },
  })
}

export function useCreateOrderMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: { address: string; phone: string; paymentMethod: string }) => {
      const res = await api.post('/api/orders', payload)
      return res.data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
      void queryClient.invalidateQueries({ queryKey: ['cart'] })
    },
  })
}

export function useOrdersQuery(enabled = true) {
  return useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const res = await api.get('/api/orders')
      return res.data as any[]
    },
    enabled,
    staleTime: 30_000,
  })
}

export function useSecureAccountsQuery(enabled = true) {
  return useQuery({
    queryKey: ['secure-accounts'],
    queryFn: async () => {
      const res = await api.get('/api/auth/secure-accounts')
      return res.data as SecureAccount[]
    },
    enabled,
    staleTime: 30_000,
  })
}

export function useDeleteSecureAccountMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ userId }: { userId: string }) => {
      const res = await api.delete(`/api/admin/users/${userId}`)
      return res.data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['secure-accounts'] })
    },
  })
}

export function useUpdateSecureAccountRoleMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      const res = await api.patch(`/api/admin/users/${userId}/role`, { role })
      return res.data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['secure-accounts'] })
    },
  })
}

export function useAdminActivityQuery(enabled = true) {
  return useQuery({
    queryKey: ['admin-activity'],
    queryFn: async () => {
      const res = await api.get('/api/admin/activity')
      return res.data as Array<{ id: string; entity: string; action: string; createdAt: string }>
    },
    enabled,
    staleTime: 30_000,
  })
}

export function useAdminStatsQuery(enabled = true) {
  return useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const res = await api.get('/api/orders/stats')
      return res.data as AdminStats
    },
    enabled,
    staleTime: 30_000,
  })
}
