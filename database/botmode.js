//---------------------[ DATABASE: BOTMODE ] -----------------------\\

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { config } from '../settings/settings.js'

const DB_PATH = './database/data/botmode.json'

if (!existsSync('./database/data')) {
  mkdirSync('./database/data', { recursive: true })
}

function loadDB() {
  if (!existsSync(DB_PATH)) {
    const initial = { prefix: null, mode: 'public', chatScope: 'all' }
    writeFileSync(DB_PATH, JSON.stringify(initial, null, 2))
    return initial
  }
  const db = JSON.parse(readFileSync(DB_PATH, 'utf-8'))
  if (typeof db.prefix === 'undefined') db.prefix = null
  if (db.mode !== 'self' && db.mode !== 'public') db.mode = 'public'
  if (!['all', 'group', 'private'].includes(db.chatScope)) db.chatScope = 'all'
  return db
}

function saveDB(data) {
  writeFileSync(DB_PATH, JSON.stringify(data, null, 2))
}

export function getPrefix() {
  const db = loadDB()
  return db.prefix || config.prefix
}

export function setGlobalPrefix(newPrefix) {
  const trimmed = String(newPrefix || '').trim()
  if (!trimmed) return getPrefix()
  const db = loadDB()
  db.prefix = trimmed
  saveDB(db)
  config.prefix = trimmed
  return trimmed
}

export function getBotMode() {
  return loadDB().mode
}

export function isSelfMode() {
  return loadDB().mode === 'self'
}

export function setBotMode(mode) {
  const value = mode === 'self' ? 'self' : 'public'
  const db = loadDB()
  db.mode = value
  saveDB(db)
  return value
}


export function getChatScope() {
  return loadDB().chatScope || 'all'
}

export function setChatScope(scope) {
  const value = ['group', 'private'].includes(scope) ? scope : 'all'
  const db = loadDB()
  db.chatScope = value
  saveDB(db)
  return value
}

export function isChatScopeAllowed(jid, isGroupFn) {
  const scope = getChatScope()
  const group = typeof isGroupFn === 'function' ? Boolean(isGroupFn(jid)) : String(jid || '').endsWith('@g.us')
  if (scope === 'group') return group
  if (scope === 'private') return !group
  return true
}

export default { getPrefix, setGlobalPrefix, getBotMode, isSelfMode, setBotMode, getChatScope, setChatScope, isChatScopeAllowed }

export function isPrefixRequired() {
  const db = loadDB()
  if (typeof db.prefixMode === 'undefined') return true
  return db.prefixMode !== false
}

export function setPrefixMode(required) {
  const db = loadDB()
  db.prefixMode = !!required
  saveDB(db)
  return !!required
}
