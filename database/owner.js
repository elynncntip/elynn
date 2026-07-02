//---------------------[ DATABASE: OWNER ] -----------------------\\

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { config, normalizePhoneNumber } from '../settings/settings.js'

const DB_PATH = './database/data/owner.json'
const MAIN_OWNERS = [...new Set((config.ownerNumber || []).map(normalizePhoneNumber).filter(Boolean))]

if (!existsSync('./database/data')) {
  mkdirSync('./database/data', { recursive: true })
}

function normalizeOwnerList(values = []) {
  return [...new Set(values.map(normalizePhoneNumber).filter(Boolean))]
}

function loadDB() {
  if (!existsSync(DB_PATH)) {
    const initial = { extraOwners: [] }
    writeFileSync(DB_PATH, JSON.stringify(initial, null, 2))
    return initial
  }

  try {
    const db = JSON.parse(readFileSync(DB_PATH, 'utf-8'))
    db.extraOwners = normalizeOwnerList(Array.isArray(db.extraOwners) ? db.extraOwners : [])
    return db
  } catch {
    return { extraOwners: [] }
  }
}

function saveDB(data) {
  const normalized = {
    ...data,
    extraOwners: normalizeOwnerList(data.extraOwners)
  }
  writeFileSync(DB_PATH, JSON.stringify(normalized, null, 2))
}

export function getMainOwners() {
  return [...MAIN_OWNERS]
}

export function getAllOwners() {
  const db = loadDB()
  return [...new Set([...MAIN_OWNERS, ...db.extraOwners])]
}

export function isOwner(sender) {
  const num = normalizePhoneNumber(sender)
  return !!num && getAllOwners().includes(num)
}

export function addOwner(value) {
  const clean = normalizePhoneNumber(value)
  if (!clean) return { ok: false, reason: 'invalid' }
  if (MAIN_OWNERS.includes(clean)) return { ok: false, reason: 'main' }

  const db = loadDB()
  if (db.extraOwners.includes(clean)) return { ok: false, reason: 'exists' }

  db.extraOwners.push(clean)
  saveDB(db)
  return { ok: true, number: clean }
}

export function delOwner(value) {
  const clean = normalizePhoneNumber(value)
  if (!clean) return { ok: false, reason: 'invalid' }
  if (MAIN_OWNERS.includes(clean)) return { ok: false, reason: 'main' }

  const db = loadDB()
  const before = db.extraOwners.length
  db.extraOwners = db.extraOwners.filter(number => number !== clean)
  if (db.extraOwners.length === before) return { ok: false, reason: 'notfound' }

  saveDB(db)
  return { ok: true, number: clean }
}

export function listOwners() {
  return getAllOwners()
}

export default {
  getMainOwners,
  getAllOwners,
  isOwner,
  addOwner,
  delOwner,
  listOwners
}
