//---------------------[ DATABASE: LIMIT ] -----------------------\\

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'

const DB_PATH = './database/data/limit.json'
const DEFAULT_LIMIT = 100

if (!existsSync('./database/data')) {
  mkdirSync('./database/data', { recursive: true })
}

function loadDB() {
  if (!existsSync(DB_PATH)) {
    const initial = { enabled: false, defaultLimit: DEFAULT_LIMIT, users: {} }
    writeFileSync(DB_PATH, JSON.stringify(initial, null, 2))
    return initial
  }
  const db = JSON.parse(readFileSync(DB_PATH, 'utf-8'))
  if (typeof db.enabled !== 'boolean') db.enabled = false
  if (typeof db.defaultLimit !== 'number') db.defaultLimit = DEFAULT_LIMIT
  if (!db.users || typeof db.users !== 'object') db.users = {}
  return db
}

function saveDB(data) {
  writeFileSync(DB_PATH, JSON.stringify(data, null, 2))
}

export function isLimitEnabled() {
  return loadDB().enabled
}

export function setLimitEnabled(value) {
  const db = loadDB()
  db.enabled = !!value
  saveDB(db)
  return db.enabled
}

function ensureUser(db, jid) {
  if (!db.users[jid]) {
    db.users[jid] = { limit: db.defaultLimit }
  }
  return db.users[jid]
}

export function getLimit(jid) {
  const db = loadDB()
  const u = ensureUser(db, jid)
  return u.limit
}

export function useLimit(jid) {
  const db = loadDB()
  const u = ensureUser(db, jid)
  if (u.limit <= 0) {
    saveDB(db)
    return false
  }
  u.limit--
  saveDB(db)
  return true
}

export function setLimitAll(value) {
  const n = parseInt(value)
  if (isNaN(n) || n < 0) return false
  const db = loadDB()
  db.defaultLimit = n
  for (const jid of Object.keys(db.users)) {
    db.users[jid].limit = n
  }
  saveDB(db)
  return n
}

export function addLimitUser(jid, amount) {
  const n = parseInt(amount)
  if (isNaN(n) || n <= 0) return false
  const db = loadDB()
  const u = ensureUser(db, jid)
  u.limit += n
  saveDB(db)
  return u.limit
}

export function delLimitUser(jid, amount) {
  const n = parseInt(amount)
  if (isNaN(n) || n <= 0) return false
  const db = loadDB()
  const u = ensureUser(db, jid)
  u.limit = Math.max(0, u.limit - n)
  saveDB(db)
  return u.limit
}

export function resetLimitUser(jid) {
  const db = loadDB()
  const u = ensureUser(db, jid)
  u.limit = db.defaultLimit
  saveDB(db)
  return u.limit
}

export function getDefaultLimit() {
  return loadDB().defaultLimit
}

export default { isLimitEnabled, setLimitEnabled, getLimit, useLimit, setLimitAll, addLimitUser, delLimitUser, resetLimitUser, getDefaultLimit }
