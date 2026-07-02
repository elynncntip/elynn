//---------------------[ DATABASE: REGISTER ] -----------------------\\

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'

const DB_PATH = './database/data/register.json'

if (!existsSync('./database/data')) {
  mkdirSync('./database/data', { recursive: true })
}

function loadDB() {
  if (!existsSync(DB_PATH)) {
    const initial = { onlyDaftar: false, users: {} }
    writeFileSync(DB_PATH, JSON.stringify(initial, null, 2))
    return initial
  }
  const db = JSON.parse(readFileSync(DB_PATH, 'utf-8'))
  if (typeof db.onlyDaftar !== 'boolean') db.onlyDaftar = false
  if (!db.users) db.users = {}
  return db
}

function saveDB(data) {
  writeFileSync(DB_PATH, JSON.stringify(data, null, 2))
}

export function isOnlyDaftarEnabled() {
  return loadDB().onlyDaftar
}

export function setOnlyDaftar(value) {
  const db = loadDB()
  db.onlyDaftar = !!value
  saveDB(db)
  return db.onlyDaftar
}

export function isRegistered(jid) {
  const db = loadDB()
  return !!db.users[jid]
}

export function getRegistration(jid) {
  const db = loadDB()
  return db.users[jid] || null
}

export function registerUser(jid, name, age) {
  const db = loadDB()
  if (db.users[jid]) {
    return { ok: false, reason: 'already' }
  }
  db.users[jid] = {
    jid,
    name,
    age,
    registeredAt: Date.now()
  }
  saveDB(db)
  return { ok: true, data: db.users[jid] }
}

export function unregisterUser(jid) {
  const db = loadDB()
  if (!db.users[jid]) return false
  delete db.users[jid]
  saveDB(db)
  return true
}

export default { isOnlyDaftarEnabled, setOnlyDaftar, isRegistered, getRegistration, registerUser, unregisterUser }
