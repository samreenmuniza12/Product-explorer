import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { cleanup, render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ProductCollection from '../src/components/products/ProductCollection'
import App from '../src/App'
import { getProducts, getProductById } from '../src/services/productApi'

vi.mock('../src/services/productApi', () => ({ getProducts: vi.fn(), getProductById: vi.fn() }))
const products = Array.from({ length: 30 }, (_, index) => ({
  id: index + 1, name: `Chair ${index + 1}`, price: index + 9.99,
  category: index % 2 ? 'office' : 'home', image: '/test.png',
  stock: 3, description: 'A test chair', rating: 4,
}))

beforeEach(() => {
  window.history.replaceState(null, '', '/')
  localStorage.clear()
  vi.resetAllMocks()
  getProducts.mockResolvedValue(products)
  getProductById.mockImplementation(async id => products.find(product => product.id === Number(id)))
})
afterEach(cleanup)
const collection = () => screen.getByRole('list', { name: 'Product collection' })

test('loads another batch, focuses its first card, and resets the batch when filtering', async () => {
  const user = userEvent.setup()
  render(<ProductCollection />)
  await screen.findByText('Showing 12 of 30 products.')
  expect(within(collection()).getAllByRole('listitem')).toHaveLength(12)
  await user.click(screen.getByRole('button', { name: 'Load more products' }))
  expect(within(collection()).getAllByRole('listitem')).toHaveLength(24)
  expect(document.activeElement).toBe(within(collection()).getAllByRole('listitem')[12])
  await user.click(screen.getByRole('button', { name: 'Load more products' }))
  expect(within(collection()).getAllByRole('listitem')).toHaveLength(30)
  expect(screen.queryByRole('button', { name: 'Load more products' })).toBeNull()
  await user.selectOptions(screen.getByLabelText('Category'), 'home')
  expect(within(collection()).getAllByRole('listitem')).toHaveLength(12)
  expect(screen.getByText(/Showing 12 of 15 products/)).toBeTruthy()
})

test('combines search, category and price across the full catalog before sorting and batching', async () => {
  const user = userEvent.setup()
  render(<ProductCollection />)
  await screen.findByText('Showing 12 of 30 products.')
  await user.type(screen.getByLabelText('Search products'), 'Chair 2')
  await user.selectOptions(screen.getByLabelText('Category'), 'office')
  await user.type(screen.getByLabelText('Minimum price'), '30')
  await user.type(screen.getByLabelText('Maximum price'), '36')
  await user.selectOptions(screen.getByLabelText('Sort by'), 'price-desc')
  const names = within(collection()).getAllByRole('heading', { level: 3 }).map(node => node.textContent)
  expect(names).toEqual(['Chair 26', 'Chair 24', 'Chair 22'])
  expect(new URLSearchParams(window.location.search).get('sort')).toBe('price-desc')
  await user.click(screen.getByRole('button', { name: 'Clear filters' }))
  expect(window.location.search).toBe('')
  expect(within(collection()).getAllByRole('listitem')).toHaveLength(12)
})

test('restores shared URL filters and recovers from no matches', async () => {
  window.history.replaceState(null, '', '/?q=missing&category=home&sort=price-asc&min=10&max=30')
  const user = userEvent.setup()
  render(<ProductCollection />)
  await screen.findByText('Nothing here just yet')
  expect(screen.getByLabelText('Search products').value).toBe('missing')
  await user.click(screen.getByRole('button', { name: 'Reset filters' }))
  expect(screen.getByLabelText('Search products').value).toBe('')
  expect(screen.getByLabelText('Category').value).toBe('all')
  expect(window.location.search).toBe('')
  expect(within(collection()).getAllByRole('listitem')).toHaveLength(12)
})

test('shows an invalid price range and recovers after clearing filters', async () => {
  window.history.replaceState(null, '', '/?min=50&max=10')
  const user = userEvent.setup()
  render(<ProductCollection />)
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Enter non-negative prices, with maximum equal to or greater than minimum.')
  expect(screen.getByLabelText('Minimum price').getAttribute('aria-invalid')).toBe('true')
  expect(within(collection()).queryAllByRole('listitem')).toHaveLength(0)
  await user.click(screen.getByRole('button', { name: 'Clear filters' }))
  expect(screen.queryByRole('alert')).toBeNull()
  expect(within(collection()).getAllByRole('listitem')).toHaveLength(12)
})

test('retries a failed catalog request', async () => {
  getProducts.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(products)
  const user = userEvent.setup()
  render(<ProductCollection />)
  await screen.findByRole('alert')
  await user.click(screen.getByRole('button', { name: 'Retry', exact: true }))
  await screen.findByText('Showing 12 of 30 products.')
  expect(getProducts).toHaveBeenCalledTimes(2)
})

test('connects product details to cart quantity, decimal subtotal and saved state', async () => {
  const user = userEvent.setup()
  render(<App />)
  await screen.findByText('Showing 12 of 30 products.')
  await user.click(screen.getByRole('link', { name: 'View details for Chair 1' }))
  await user.click(await screen.findByRole('button', { name: 'Add to cart' }))
  await user.click(screen.getByRole('link', { name: /Cart.*1 unit/ }))
  const increase = await screen.findByRole('button', { name: 'Increase quantity of Chair 1' })
  await user.click(increase)
  const summary = screen.getByRole('region', { name: 'Cart summary' })
  expect(within(summary).getByText('$19.98', { selector: 'dd' })).toBeTruthy()
  expect(JSON.parse(localStorage.getItem('product-explorer-cart'))[0].quantity).toBe(2)
  await user.click(increase)
  expect(increase.disabled).toBe(true)
})

test('blocks checkout while a restored cart check fails and enables it after retry', async () => {
  window.history.replaceState(null, '', '/?view=cart')
  localStorage.setItem('product-explorer-cart', JSON.stringify([{ id: 1, name: 'Chair 1', price: 9.99, quantity: 2 }]))
  getProductById.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(products[0])
  const user = userEvent.setup()
  render(<App />)
  const checkout = screen.getByRole('button', { name: 'Proceed to checkout' })
  expect(checkout.disabled).toBe(true)
  await user.click(await screen.findByRole('button', { name: 'Retry stock check' }))
  await waitFor(() => expect(checkout.disabled).toBe(false))
  expect(screen.queryByRole('button', { name: 'Retry stock check' })).toBeNull()
  expect(within(screen.getByRole('region', { name: 'Cart summary' })).getByText('$19.98', { selector: 'dd' })).toBeTruthy()
})
