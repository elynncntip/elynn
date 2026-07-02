//---------------------[ DATABASE: AUTOAI ] -----------------------\\

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs'
import apiSettings from '../settings/settings-api.js'

const DATA_DIR = './database/data'
const DB_PATH = `${DATA_DIR}/autoai.json`
const TMP_PATH = `${DB_PATH}.tmp`
if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })

const DEFAULT_PROMPT = String(apiSettings.autoAi?.systemPrompt || 'Kamu adalah Elynn AI, asisten WhatsApp by Elynn.')

function defaultDB() {
  return { globalEnabled: true, pcEnabled: false, groups: {}, systemPrompt: DEFAULT_PROMPT, histories: {} }
}

function loadDB() {
  if (!existsSync(DB_PATH)) writeFileSync(DB_PATH, JSON.stringify(defaultDB(), null, 2))
  try {
    const parsed = JSON.parse(readFileSync(DB_PATH, 'utf8'))
    return { ...defaultDB(), ...(parsed && typeof parsed === 'object' ? parsed : {}) }
  } catch {
    return defaultDB()
  }
}

function saveDB(db) {
  writeFileSync(TMP_PATH, JSON.stringify(db, null, 2))
  renameSync(TMP_PATH, DB_PATH)
}

export function isAutoAiEnabled(jid, isGroup) {
  const db = loadDB()
  if (db.globalEnabled === false) return false
  return isGroup ? Boolean(db.groups?.[jid]) : Boolean(db.pcEnabled)
}


export function isAutoAiGlobalEnabled() {
  return loadDB().globalEnabled !== false
}

export function setAutoAiGlobalEnabled(enabled) {
  const db = loadDB()
  db.globalEnabled = Boolean(enabled)
  saveDB(db)
  return db.globalEnabled
}

export function setAutoAiPc(enabled) {
  const db = loadDB()
  db.pcEnabled = Boolean(enabled)
  saveDB(db)
  return db.pcEnabled
}

export function setAutoAiGroup(jid, enabled) {
  const db = loadDB()
  db.groups = { ...(db.groups || {}), [String(jid)]: Boolean(enabled) }
  saveDB(db)
  return db.groups[String(jid)]
}

export function setAutoAiAll(enabled, groupJid = '') {
  const db = loadDB()
  db.pcEnabled = Boolean(enabled)
  if (groupJid) db.groups = { ...(db.groups || {}), [String(groupJid)]: Boolean(enabled) }
  saveDB(db)
  return { pcEnabled: db.pcEnabled, groupEnabled: groupJid ? db.groups[groupJid] : null }
}

export function getAutoAiSettings() {
  const db = loadDB()
  return { globalEnabled: db.globalEnabled !== false, pcEnabled: Boolean(db.pcEnabled), groups: { ...(db.groups || {}) }, systemPrompt: db.systemPrompt || DEFAULT_PROMPT }
}

export function setAutoAiPrompt(prompt) {
  const value = String(prompt || '').trim().slice(0, 12000)
  if (!value) throw new Error('Prompt tidak boleh kosong')
  const db = loadDB()
  db.systemPrompt = value
  saveDB(db)
  return value
}

export function historyKey(jid, isGroup) {
  return `${isGroup ? 'gc' : 'pc'}:${String(jid)}`
}

export function getAutoAiHistory(key) {
  const db = loadDB()
  return Array.isArray(db.histories?.[key]) ? db.histories[key] : []
}

export function appendAutoAiHistory(key, messages) {
  const db = loadDB()
  const current = Array.isArray(db.histories?.[key]) ? db.histories[key] : []
  let next = [...current, ...(Array.isArray(messages) ? messages : [messages])]
    .filter(item => item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string')
    .slice(-36)
  while (JSON.stringify(next).length > 30000 && next.length > 8) next.shift()
  db.histories = { ...(db.histories || {}), [key]: next }
  saveDB(db)
  return next
}

export function clearAutoAiHistory(key) {
  const db = loadDB()
  delete db.histories[key]
  saveDB(db)
}
