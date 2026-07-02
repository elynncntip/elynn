//---------------------[ DATABASE: STORE PRODUCTS ] -----------------------\\

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import crypto from 'crypto'

const DIR = './database/data'
const FILE = `${DIR}/store-products.json`
const TMP = `${FILE}.tmp`
if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true })

let cache = null

function normalizeText(value) {
  return String(value || '').trim().replace(/\s+/g, ' ')
}

function keyOf(category, name) {
  return `${normalizeText(category).toLowerCase()}::${normalizeText(name).toLowerCase()}`
}

function slug(value) {
  return normalizeText(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || 'item'
}

function activeReservations(product, now = Date.now()) {
  const reservations = Array.isArray(product?.reservations) ? product.reservations : []
  return reservations.filter(item => {
    if (Number(item?.expiresAt || 0) > 0) return Number(item.expiresAt) > now
    return now - Number(item?.reservedAt || 0) < 24 * 60 * 60 * 1000
  })
}

export function availableProductStock(product) {
  const stock = Array.isArray(product?.stock) ? product.stock.length : 0
  return Math.max(0, stock - activeReservations(product).length)
}

function load() {
  if (cache) return cache
  if (!existsSync(FILE)) {
    cache = { products: {} }
    return cache
  }
  try {
    const parsed = JSON.parse(readFileSync(FILE, 'utf8'))
    cache = { products: {}, ...(parsed && typeof parsed === 'object' ? parsed : {}) }
  } catch {
    cache = { products: {} }
  }
  return cache
}

function save(db) {
  cache = db
  writeFileSync(TMP, JSON.stringify(db, null, 2))
  renameSync(TMP, FILE)
}

export function addProduct(category, name, price, firstStockContent) {
  const cat = normalizeText(category)
  const productName = normalizeText(name)
  const amount = Math.floor(Number(price))
  const content = String(firstStockContent || '').trim()
  if (!cat || !productName) throw new Error('Kategori dan nama produk wajib diisi')
  if (!Number.isFinite(amount) || amount < 0) throw new Error('Harga produk tidak valid')
  if (!content) throw new Error('Isi produk awal wajib diisi')
  const db = load()
  const key = keyOf(cat, productName)
  if (Object.values(db.products).some(item => item.key === key)) throw new Error('Produk dengan kategori dan nama tersebut sudah ada')
  const id = `${slug(cat)}-${slug(productName)}-${crypto.randomBytes(3).toString('hex')}`
  db.products[id] = {
    id,
    key,
    category: cat,
    categoryKey: slug(cat),
    name: productName,
    price: amount,
    stock: [{ id: crypto.randomUUID(), content, addedAt: Date.now() }],
    reservations: [],
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
  save(db)
  return structuredClone(db.products[id])
}

export function addProductStock(category, name, quantity, contentInput) {
  const qty = Math.max(1, Math.floor(Number(quantity) || 0))
  const db = load()
  const key = keyOf(category, name)
  const product = Object.values(db.products).find(item => item.key === key)
  if (!product) throw new Error('Produk belum ada. Gunakan .addproduk terlebih dahulu')
  const raw = String(contentInput || '').trim()
  if (!raw) throw new Error('Isi stok wajib diisi')
  const candidates = raw.split(/\r?\n|\|\|/).map(value => value.trim()).filter(Boolean)
  const contents = candidates.length === qty ? candidates : Array.from({ length: qty }, (_, index) => candidates[index] || raw)
  for (const content of contents) product.stock.push({ id: crypto.randomUUID(), content, addedAt: Date.now() })
  product.updatedAt = Date.now()
  save(db)
  return structuredClone(product)
}

export function getProductById(id) {
  const item = load().products[String(id)]
  if (!item) return null
  const copy = structuredClone(item)
  copy.reservations = activeReservations(copy)
  copy.availableStock = availableProductStock(copy)
  return copy
}

export function findProduct(category, name) {
  const key = keyOf(category, name)
  const item = Object.values(load().products).find(product => product.key === key)
  return item ? structuredClone(item) : null
}

export function listProducts() {
  return Object.values(load().products).map(item => {
    const copy = structuredClone(item)
    copy.reservations = activeReservations(copy)
    copy.availableStock = availableProductStock(copy)
    return copy
  }).sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))
}

export function listProductCategories() {
  const grouped = new Map()
  for (const product of Object.values(load().products)) {
    const current = grouped.get(product.categoryKey) || { key: product.categoryKey, name: product.category, productCount: 0, stockCount: 0 }
    current.productCount += 1
    current.stockCount += availableProductStock(product)
    grouped.set(product.categoryKey, current)
  }
  return [...grouped.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export function listProductsByCategory(categoryKey) {
  return listProducts().filter(item => item.categoryKey === String(categoryKey))
}

export function deleteProduct(category, name) {
  const db = load()
  const key = keyOf(category, name)
  const entry = Object.entries(db.products).find(([, product]) => product.key === key)
  if (!entry) return null
  const [id, product] = entry
  if (activeReservations(product).length > 0) throw new Error('Produk masih memiliki transaksi/reservasi aktif dan belum aman dihapus')
  delete db.products[id]
  save(db)
  return structuredClone(product)
}

export function reserveProductStock(productId, transactionId, ttlMs = 24 * 60 * 60 * 1000) {
  const db = load()
  const product = db.products[String(productId)]
  if (!product) throw new Error('Produk tidak ditemukan')
  const now = Date.now()
  product.reservations = activeReservations(product, now)
  if (product.reservations.some(item => item.transactionId === String(transactionId))) return structuredClone(product)
  const available = (Array.isArray(product.stock) ? product.stock.length : 0) - product.reservations.length
  if (available <= 0) throw new Error('Stok produk habis atau sedang dipesan pelanggan lain')
  product.reservations.push({ transactionId: String(transactionId), reservedAt: now, expiresAt: now + Math.max(60_000, Number(ttlMs) || 0) })
  product.updatedAt = now
  save(db)
  return structuredClone(product)
}

export function releaseProductReservation(productId, transactionId) {
  const db = load()
  const product = db.products[String(productId)]
  if (!product) return false
  product.reservations = Array.isArray(product.reservations) ? product.reservations : []
  const before = product.reservations.length
  product.reservations = product.reservations.filter(item => item.transactionId !== String(transactionId))
  if (before === product.reservations.length) return false
  product.updatedAt = Date.now()
  save(db)
  return true
}

export function popProductStock(productId, transactionId = '') {
  const db = load()
  const product = db.products[String(productId)]
  if (!product) throw new Error('Produk tidak ditemukan')
  product.reservations = activeReservations(product)
  if (transactionId && !product.reservations.some(item => item.transactionId === String(transactionId))) throw new Error('Reservasi stok transaksi tidak ditemukan atau sudah kedaluwarsa')
  if (!Array.isArray(product.stock) || product.stock.length === 0) throw new Error('Stok produk habis')
  const unit = product.stock.shift()
  if (transactionId) product.reservations = product.reservations.filter(item => item.transactionId !== String(transactionId))
  product.updatedAt = Date.now()
  save(db)
  return { product: structuredClone(product), unit: structuredClone(unit) }
}

export function restoreProductStock(productId, unit, transactionId = '') {
  const db = load()
  const product = db.products[String(productId)]
  if (!product || !unit) return false
  product.stock = Array.isArray(product.stock) ? product.stock : []
  product.reservations = activeReservations(product)
  product.stock.unshift(unit)
  if (transactionId && !product.reservations.some(item => item.transactionId === String(transactionId))) {
    const now = Date.now()
    product.reservations.push({ transactionId: String(transactionId), reservedAt: now, expiresAt: now + 24 * 60 * 60 * 1000 })
  }
  product.updatedAt = Date.now()
  save(db)
  return true
}

export default { addProduct, addProductStock, getProductById, findProduct, listProducts, listProductCategories, listProductsByCategory, deleteProduct, reserveProductStock, releaseProductReservation, popProductStock, restoreProductStock, availableProductStock }
