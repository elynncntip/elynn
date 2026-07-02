//---------------------[ DATABASE: SURFSENSE HISTORY ] -----------------------\\

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'

const DIR = './database/data'
const FILE = `${DIR}/surfsense.json`
const TMP = `${FILE}.tmp`
const MAX_MESSAGES = 24
if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true })

function load() {
  if (!existsSync(FILE)) return {}
  try { return JSON.parse(readFileSync(FILE, 'utf8')) || {} } catch { return {} }
}

function save(db) {
  writeFileSync(TMP, JSON.stringify(db, null, 2))
  renameSync(TMP, FILE)
}

export function getSurfSenseHistory(jid) {
  const value = load()[String(jid)]
  return Array.isArray(value?.messages) ? value.messages.slice(-MAX_MESSAGES) : []
}

export function setSurfSenseHistory(jid, messages) {
  const db = load()
  db[String(jid)] = {
    messages: Array.isArray(messages) ? messages.slice(-MAX_MESSAGES) : [],
    updatedAt: Date.now()
  }
  save(db)
  return db[String(jid)].messages
}

export function clearSurfSenseHistory(jid) {
  const db = load()
  delete db[String(jid)]
  save(db)
}
