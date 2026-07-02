//---------------------[ DATABASE: STORE TRANSACTIONS ] -----------------------\\

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import crypto from 'crypto'

const DIR = './database/data'
const FILE = `${DIR}/store-transactions.json`
const TMP = `${FILE}.tmp`
if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true })

let cache = null
const locks = new Map()

function normalizeJid(jid) {
  const raw = String(jid || '').trim()
  const parts = raw.split('@')
  if (parts.length < 2) return raw
  return `${parts[0].split(':')[0]}@${parts[1].split(':')[0]}`
}

function load() {
  if (cache) return cache
  if (!existsSync(FILE)) {
    cache = { transactions: {} }
    return cache
  }
  try {
    const parsed = JSON.parse(readFileSync(FILE, 'utf8'))
    cache = { transactions: {}, ...(parsed && typeof parsed === 'object' ? parsed : {}) }
  } catch {
    cache = { transactions: {} }
  }
  return cache
}

function save(db) {
  cache = db
  writeFileSync(TMP, JSON.stringify(db, null, 2))
  renameSync(TMP, FILE)
}

function generateId() {
  const date = new Date()
  const stamp = date.toISOString().replace(/\D/g, '').slice(2, 14)
  return `TRX${stamp}${crypto.randomBytes(3).toString('hex').toUpperCase()}`
}

export function createTransaction(input) {
  const db = load()
  let id = generateId()
  while (db.transactions[id]) id = generateId()
  const now = Date.now()
  db.transactions[id] = {
    id,
    type: String(input.type || 'product'),
    buyerJid: normalizeJid(input.buyerJid),
    sourceJid: normalizeJid(input.sourceJid),
    amount: Math.max(0, Math.floor(Number(input.amount) || 0)),
    paymentMode: String(input.paymentMode || 'manual'),
    status: String(input.status || 'pending_payment'),
    payload: input.payload || {},
    payment: input.payment || {},
    history: [{ status: String(input.status || 'pending_payment'), at: now, note: 'transaction-created' }],
    createdAt: now,
    updatedAt: now
  }
  save(db)
  return structuredClone(db.transactions[id])
}

export function getTransaction(id) {
  const item = load().transactions[String(id).toUpperCase()]
  return item ? structuredClone(item) : null
}

export function listTransactions(filter = {}) {
  let values = Object.values(load().transactions).map(item => structuredClone(item))
  if (filter.buyerJid) values = values.filter(item => item.buyerJid === normalizeJid(filter.buyerJid))
  if (filter.status) {
    const statuses = Array.isArray(filter.status) ? filter.status : [filter.status]
    values = values.filter(item => statuses.includes(item.status))
  }
  if (filter.type) values = values.filter(item => item.type === filter.type)
  return values.sort((a, b) => b.createdAt - a.createdAt)
}

export function updateTransaction(id, patch = {}, note = '') {
  const key = String(id).toUpperCase()
  const db = load()
  const current = db.transactions[key]
  if (!current) throw new Error('Transaksi tidak ditemukan')
  const previousStatus = current.status
  Object.assign(current, patch, { updatedAt: Date.now() })
  if (patch.status && patch.status !== previousStatus) {
    current.history = Array.isArray(current.history) ? current.history : []
    current.history.push({ status: patch.status, at: Date.now(), note: note || '' })
  }
  save(db)
  return structuredClone(current)
}

export function claimTransaction(id, allowedStatuses = ['paid', 'processing', 'pending_payment']) {
  const key = String(id).toUpperCase()
  const db = load()
  const current = db.transactions[key]
  if (!current) throw new Error('Transaksi tidak ditemukan')
  if (current.status === 'completed' || current.status === 'awaiting_verification') return null
  if (current.status === 'fulfilling') return null
  if (!allowedStatuses.includes(current.status)) throw new Error(`Status transaksi ${current.status} tidak dapat diproses`)
  current.status = 'fulfilling'
  current.updatedAt = Date.now()
  current.history = Array.isArray(current.history) ? current.history : []
  current.history.push({ status: 'fulfilling', at: Date.now(), note: 'fulfillment-claimed' })
  save(db)
  return structuredClone(current)
}

export async function withTransactionLock(id, fn) {
  const key = String(id).toUpperCase()
  const previous = locks.get(key) || Promise.resolve()
  const task = previous.catch(() => {}).then(fn)
  locks.set(key, task)
  try {
    return await task
  } finally {
    if (locks.get(key) === task) locks.delete(key)
  }
}

export default { createTransaction, getTransaction, listTransactions, updateTransaction, claimTransaction, withTransactionLock }
