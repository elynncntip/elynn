//---------------------[ DATABASE: STORE SESSIONS ] -----------------------\\

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'

const DIR = './database/data'
const FILE = `${DIR}/store-sessions.json`
const TMP = `${FILE}.tmp`
if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true })

let cache = null

function normalizeJid(jid) {
  const raw = String(jid || '').trim()
  const parts = raw.split('@')
  if (parts.length < 2) return raw
  return `${parts[0].split(':')[0]}@${parts[1].split(':')[0]}`
}

function load() {
  if (cache) return cache
  if (!existsSync(FILE)) {
    cache = { sessions: {} }
    return cache
  }
  try {
    const parsed = JSON.parse(readFileSync(FILE, 'utf8'))
    cache = { sessions: {}, ...(parsed && typeof parsed === 'object' ? parsed : {}) }
  } catch {
    cache = { sessions: {} }
  }
  return cache
}

function save(db) {
  cache = db
  writeFileSync(TMP, JSON.stringify(db, null, 2))
  renameSync(TMP, FILE)
}

export function getStoreSession(jid, type = '') {
  const item = load().sessions[normalizeJid(jid)]
  if (!item) return null
  if (type && item.type !== type) return null
  if (Date.now() - Number(item.updatedAt || 0) > 30 * 60 * 1000) {
    clearStoreSession(jid)
    return null
  }
  return structuredClone(item)
}

export function updateStoreSession(jid, type, patch = {}) {
  const db = load()
  const key = normalizeJid(jid)
  const current = db.sessions[key]
  db.sessions[key] = {
    ...(current?.type === type ? current : {}),
    type,
    ...patch,
    updatedAt: Date.now()
  }
  save(db)
  return structuredClone(db.sessions[key])
}

export function clearStoreSession(jid) {
  const db = load()
  delete db.sessions[normalizeJid(jid)]
  save(db)
}

export default { getStoreSession, updateStoreSession, clearStoreSession }
