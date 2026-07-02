//---------------------[ DATABASE: STORE LIST ] -----------------------\\

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'

const DIR = './database/data'
const FILE = `${DIR}/store-list.json`
const TMP = `${FILE}.tmp`
if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true })

let cache = null

function normalizeKeyword(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ')
}

function load() {
  if (cache) return cache
  if (!existsSync(FILE)) {
    cache = { entries: {} }
    return cache
  }
  try {
    const parsed = JSON.parse(readFileSync(FILE, 'utf8'))
    cache = { entries: {}, ...(parsed && typeof parsed === 'object' ? parsed : {}) }
  } catch {
    cache = { entries: {} }
  }
  return cache
}

function save(db) {
  cache = db
  writeFileSync(TMP, JSON.stringify(db, null, 2))
  renameSync(TMP, FILE)
}

export function setStoreListEntry(keyword, response) {
  const key = normalizeKeyword(keyword)
  const text = String(response || '').trim()
  if (!key) throw new Error('Kata kunci wajib diisi')
  if (!text) throw new Error('Isi balasan wajib diisi')
  const db = load()
  db.entries[key] = { keyword: key, response: text, updatedAt: Date.now() }
  save(db)
  return { ...db.entries[key] }
}

export function deleteStoreListEntry(keyword) {
  const key = normalizeKeyword(keyword)
  const db = load()
  if (!db.entries[key]) return false
  delete db.entries[key]
  save(db)
  return true
}

export function getStoreListEntry(keyword) {
  const key = normalizeKeyword(keyword)
  const item = load().entries[key]
  return item ? { ...item } : null
}

export function listStoreListEntries() {
  return Object.values(load().entries).map(item => ({ ...item })).sort((a, b) => a.keyword.localeCompare(b.keyword))
}

export default { setStoreListEntry, deleteStoreListEntry, getStoreListEntry, listStoreListEntries }
