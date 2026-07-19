import { http, HttpResponse } from 'msw'

export const handlers = [
  http.get('http://localhost:5000/api/products', () => {
    return HttpResponse.json({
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
    })
  }),

  http.get('http://localhost:5000/api/auth/me', () => {
    return HttpResponse.json(null)
  }),

  http.get('http://localhost:5000/api/cart', () => {
    return HttpResponse.json({ items: [] })
  }),

  http.get('http://localhost:5000/api/orders/most-bought', () => {
    return HttpResponse.json({ name: 'Wireless Headphones', quantity: 45 })
  }),

  http.get(/.*/, ({ request }) => {
    return HttpResponse.json({ message: 'Unhandled request in test mock' }, { status: 404 })
  }),
]
