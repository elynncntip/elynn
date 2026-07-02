//---------------------[ DATABASE: STORE SETTINGS ] -----------------------\\

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'

const DIR = './database/data'
const FILE = `${DIR}/store-settings.json`
const TMP = `${FILE}.tmp`
const DEFAULTS = Object.freeze({ paymentMode: 'manual', updatedAt: 0 })

if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true })

let cache = null

function load() {
  if (cache) return cache
  if (!existsSync(FILE)) {
    cache = { ...DEFAULTS }
    return cache
  }
  try {
    const parsed = JSON.parse(readFileSync(FILE, 'utf8'))
    cache = { ...DEFAULTS, ...(parsed && typeof parsed === 'object' ? parsed : {}) }
  } catch {
    cache = { ...DEFAULTS }
  }
  return cache
}

function save(value) {
  cache = { ...value }
  writeFileSync(TMP, JSON.stringify(cache, null, 2))
  renameSync(TMP, FILE)
}

export function getStoreSettings() {
  return { ...load() }
}

export function setPaymentMode(mode) {
  const normalized = String(mode || '').toLowerCase()
  if (!['manual', 'automatic'].includes(normalized)) throw new Error('Mode pembayaran harus manual atau automatic')
  const next = { ...load(), paymentMode: normalized, updatedAt: Date.now() }
  save(next)
  return { ...next }
}

export default { getStoreSettings, setPaymentMode }
