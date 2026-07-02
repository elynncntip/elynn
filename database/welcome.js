//---------------------[ DATABASE: WELCOME ] -----------------------\\

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'

const lokasiFileDatabaseWelcomeGrup = './database/data/welcome.json'
const DEFAULT_WELCOME_TYPE = 'v1'

if (!existsSync('./database/data')) {
  mkdirSync('./database/data', { recursive: true })
}

function normalizeGrupJid(jid) {
  if (!jid) return jid
  const parts = String(jid).split('@')
  if (parts.length < 2) return String(jid)
  const localPart = parts[0].split(':')[0]
  const domain = parts[1].split(':')[0]
  return `${localPart}@${domain}`
}

function muatDatabaseWelcomeGrup() {
  if (!existsSync(lokasiFileDatabaseWelcomeGrup)) {
    writeFileSync(lokasiFileDatabaseWelcomeGrup, JSON.stringify({}))
    return {}
  }
  const raw = JSON.parse(readFileSync(lokasiFileDatabaseWelcomeGrup, 'utf-8'))

  const migrated = {}
  for (const [key, val] of Object.entries(raw || {})) {
    const normalKey = normalizeGrupJid(key)
    migrated[normalKey] = {
      id: normalKey,
      status: Boolean(val?.status),
      type: typeof val?.type === 'string' && val.type ? val.type : DEFAULT_WELCOME_TYPE,
      updatedAt: val?.updatedAt || Date.now()
    }
  }
  return migrated
}

function simpanDatabaseWelcomeGrup(dataDatabaseYangAkanDisimpan) {
  writeFileSync(lokasiFileDatabaseWelcomeGrup, JSON.stringify(dataDatabaseYangAkanDisimpan, null, 2))
}

function ensureEntry(db, id) {
  if (!db[id]) {
    db[id] = {
      id,
      status: false,
      type: DEFAULT_WELCOME_TYPE,
      updatedAt: Date.now()
    }
  }
  return db[id]
}

export async function getWelcomeConfig(idGrupYangDianalisis) {
  const id = normalizeGrupJid(idGrupYangDianalisis)
  const db = muatDatabaseWelcomeGrup()
  const entry = ensureEntry(db, id)
  return { ...entry }
}

export async function statusWelcomeGrup(idGrupYangDianalisis) {
  const cfg = await getWelcomeConfig(idGrupYangDianalisis)
  return cfg.status === true
}

export async function ubahStatusWelcomeGrup(idGrupYangAkanDiubah, statusWelcomeBaru) {
  const id = normalizeGrupJid(idGrupYangAkanDiubah)
  const db = muatDatabaseWelcomeGrup()
  const entry = ensureEntry(db, id)
  entry.status = statusWelcomeBaru === true
  entry.updatedAt = Date.now()
  simpanDatabaseWelcomeGrup(db)
  return entry.status
}

export async function getWelcomeType(idGrupYangDianalisis) {
  const cfg = await getWelcomeConfig(idGrupYangDianalisis)
  return cfg.type || DEFAULT_WELCOME_TYPE
}

export async function setWelcomeType(idGrupYangAkanDiubah, typeBaru) {
  const id = normalizeGrupJid(idGrupYangAkanDiubah)
  const db = muatDatabaseWelcomeGrup()
  const entry = ensureEntry(db, id)
  entry.type = typeof typeBaru === 'string' && typeBaru ? typeBaru : DEFAULT_WELCOME_TYPE
  entry.updatedAt = Date.now()
  simpanDatabaseWelcomeGrup(db)
  return entry.type
}

export { DEFAULT_WELCOME_TYPE }
