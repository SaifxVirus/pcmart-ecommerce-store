/* @vitest-environment jsdom */
import { render, screen, waitFor } from '@testing-library/react'
import { describe, it, expect, beforeAll } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from '../App'
import { AuthProvider } from '../components/AuthContext'
import { CartProvider } from '../components/CartContext'
import { server } from '../mocks/server'

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' })
})

describe('App routing', () => {
  it('renders the home page using the real API client and MSW handlers', async () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    })

    render(
      <MemoryRouter initialEntries={['/']}>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <CartProvider>
              <App />
            </CartProvider>
          </AuthProvider>
        </QueryClientProvider>
      </MemoryRouter>,
    )

    expect(await screen.findByText(/Performance gear/i)).toBeTruthy()

    await waitFor(() => {
      const headingElements = screen.queryAllByText(/Wireless Headphones/i)
      expect(headingElements.length).toBeGreaterThan(0)
    }, { timeout: 3000 })
  }, 10000)
})
