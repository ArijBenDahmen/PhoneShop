import { api } from './api'

export async function getProducts() {
  const { data } = await api.get('/products')
  return data
}

export async function getProductById(id) {
  const { data } = await api.get(`/products/${id}`)
  return data
}

export async function createProduct(payload) {
  const { data } = await api.post('/products', payload)
  return data
}

export async function updateProduct(id, payload) {
  const { data } = await api.put(`/products/${id}`, payload)
  return data
}

export async function deleteProduct(id) {
  const { data } = await api.delete(`/products/${id}`)
  return data
}

export async function deactivateProduct(id) {
  const { data } = await api.patch(`/products/${id}/deactivate`)
  return data
}

export async function activateProduct(id) {
  const { data } = await api.patch(`/products/${id}/activate`)
  return data
}

export async function getProductSheet(id) {
  const { data } = await api.get(`/products/${id}/sheet`)
  return data
}

export async function getProductHistory(id) {
  const { data } = await api.get(`/products/${id}/history`)
  return data
}

export async function getLowStockProducts() {
  const { data } = await api.get('/products/low-stock')
  return data
}

export async function getOutOfStockProducts() {
  const { data } = await api.get('/products/out-of-stock')
  return data
}

export async function getProductCategories() {
  const { data } = await api.get('/products/categories')
  return data
}

export async function createProductCategory(name) {
  const { data } = await api.post('/products/categories', { name })
  return data
}

export async function lookupProductCode(code) {
  const { data } = await api.get('/products/lookup', { params: { code } })
  return data
}

export async function getProductSuppliers() {
  const { data } = await api.get('/products/suppliers')
  return data
}

export async function createProductSupplier(payload) {
  const { data } = await api.post('/products/suppliers', payload)
  return data
}
