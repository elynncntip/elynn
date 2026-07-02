//---------------------[ DATABASE: PREMIUM ] -----------------------\\

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'

const DATA_DIR = './database/data'
const DB_PATH = `${DATA_DIR}/premium.json`
const TMP_PATH = `${DB_PATH}.tmp`

if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })

function premiumKey(value) {
  return String(value || '').trim().toLowerCase().replace(/:\d+@/, '@')
}

function load() {
  if (!existsSync(DB_PATH)) return { users: {} }
  try {
    const parsed = JSON.parse(readFileSync(DB_PATH, 'utf8'))
    return parsed && typeof parsed === 'object' ? { users: parsed.users || {} } : { users: {} }
  } catch {
    return { users: {} }
  }
}

function save(db) {
  writeFileSync(TMP_PATH, JSON.stringify(db, null, 2))
  renameSync(TMP_PATH, DB_PATH)
}

export function parsePremiumDuration(input) {
  const raw = String(input || '').trim().toLowerCase()
  const match = raw.match(/^(\d+)(m|h|d|w|mo|y)$/)
  if (!match) return 0
  const value = Number(match[1])
  const multipliers = {
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
    w: 7 * 86_400_000,
    mo: 30 * 86_400_000,
    y: 365 * 86_400_000
  }
  return value > 0 ? value * multipliers[match[2]] : 0
}

export function addPremium(jid, durationMs, addedBy = '') {
  const key = premiumKey(jid)
  const duration = Math.max(0, Number(durationMs) || 0)
  if (!key || !duration) throw new Error('JID atau durasi premium tidak valid')
  const db = load()
  const existing = db.users[key]
  const base = existing && Number(existing.expiresAt) > Date.now() ? Number(existing.expiresAt) : Date.now()
  db.users[key] = {
    jid: key,
    addedBy,
    addedAt: Date.now(),
    expiresAt: base + duration
  }
  save(db)
  return db.users[key]
}

export function removePremium(jid) {
  const key = premiumKey(jid)
  const db = load()
  const existed = !!db.users[key]
  delete db.users[key]
  if (existed) save(db)
  return existed
}

export function getPremium(jid) {
  const key = premiumKey(jid)
  const db = load()
  const entry = db.users[key]
  if (!entry) return null
  if (Number(entry.expiresAt) <= Date.now()) {
    delete db.users[key]
    save(db)
    return null
  }
  return entry
}

export function isPremium(jid) {
  return !!getPremium(jid)
}

export function listPremium() {
  const db = load()
  let changed = false
  for (const [jid, entry] of Object.entries(db.users)) {
    if (!entry || Number(entry.expiresAt) <= Date.now()) {
      delete db.users[jid]
      changed = true
    }
  }
  if (changed) save(db)
  return Object.values(db.users).sort((a, b) => Number(a.expiresAt) - Number(b.expiresAt))
}

export function formatPremiumRemaining(expiresAt) {
  let ms = Math.max(0, Number(expiresAt) - Date.now())
  const days = Math.floor(ms / 86_400_000); ms %= 86_400_000
  const hours = Math.floor(ms / 3_600_000); ms %= 3_600_000
  const minutes = Math.floor(ms / 60_000)
  return `${days}h ${hours}j ${minutes}m`
}

export default { addPremium, removePremium, getPremium, isPremium, listPremium, parsePremiumDuration, formatPremiumRemaining }
